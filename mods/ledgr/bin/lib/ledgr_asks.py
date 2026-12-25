"""ledgr: the one validator for asks, shared by the ledgr-asks block parser and every model
provider. Provider structured-output modes are never trusted: whatever a provider returns goes
through validate() before it reaches the spool.

Each valid ask: {text, kind, level, options, recommended, blocking, quote, repeat_of, repeat_of_handle, hash, origin,
[summary], [leads_to], [checklist], [checklist_types]}
  summary = what the user must do, precisely, readable without the reply (2026-11-23): markdown, line
  breaks kept, cut at MAX_SUMMARY; left out when the ask has none (summary_of). Optional here: the MCP
  server's declare_asks requires it itself, a block item may leave it out, the extractor always writes one.
  options = the labels, strings. With validate(leads=True) (the tool's declaration and the Stop's re-emit of it,
  never a block or the extractor: docs/design/Asks.md 16) an option may also be {"label", "leads_to"}, and
  leads_to = what choosing each leads to, a list as long as `options`, "" where an option has none, one line
  each, cut at MAX_LEADS_TO; left out when no option has one (options_of).
  checklist = with validate(checklist=True) (the tool's declaration and the Stop's re-emit of it, never a block or
  the extractor: docs/design/Asks.md 17) the ordered lines of an ask that holds several related needs: MIN_CHECKLIST
  to MAX_CHECKLIST lines, each one line, squashed, cut at MAX_CHECKLIST_LINE; [] when the declaration sent an empty
  list (the item's checklist goes); left out when it sent none, or one the rules drop (checklist_of).
  checklist_types = beside `checklist` (docs/design/Asks.md 22): how each line is answered, a list as long as
  `checklist` of "step" (ticked), "yesno" (Yes or No) or "text" (typed); present only when the checklist is a
  non-empty list and at least one line is not text. A declaration's entry may be {"line", "type"}; the lines stay
  strings, the types travel here.
  level =how much the work depends on it: "blocking" (the agent stopped or cannot finish without it),
  "needed" (the person must act for the task to be truly done; the agent went on), "optional" (an
  offer or a suggestion). No level: "needed" ("blocking" when a legacy block says "blocking": true).
  Any other value rejects the ask. blocking = (level == "blocking"), kept for older readers.
  hash = sha1 of the whitespace-collapsed passage (quote, else text), first 12 hex chars.
  repeat_of = the Request id ("rq_...") of an open or recently dismissed item the ask repeats,
  repeat_of_handle = its handle ("A5"); both null unless the model named a listed handle.
"""
import json
import os
import re

from ledgr_core import LIB, passage_hash, squash

KINDS = {"decide", "confirm", "do", "provide", "review"}
LEVELS = ("optional", "needed", "blocking")      # lowest to highest; extract.threshold uses the same names
DEFAULT_LEVEL = "needed"
MAX_ASKS = 20
MAX_TEXT = 400
MAX_QUOTE = 600
MAX_OPTIONS = 8
MAX_SUMMARY = 1000                   # store.js LIMITS.summary: cut there, never rejected for length
MAX_LEADS_TO = 120                   # config.js LIMITS.leadsTo: one option's consequence, cut, never rejected
MIN_CHECKLIST = 2                    # Asks.md 17: a checklist of one line is the ask itself (dropped, said)
MAX_CHECKLIST = 8                    # config.js LIMITS.checklist: the first 8 lines kept (said)
MAX_CHECKLIST_LINE = 160             # config.js LIMITS.checklistLine: one line, cut, never rejected
CHECKLIST_TYPES = ("step", "yesno", "text")   # Asks.md 22: how a line is answered (ticked, Yes or No, typed)
HANDLE = re.compile(r"^A\d{1,6}$")
# JavaScript's whitespace (\s, String.prototype.trim), which store.js cleanSummary cleans a summary with. Python's
# own differs: it leaves U+FEFF (a summary of only U+FEFF passed declare_asks while the store kept none, review
# 7.4) and takes U+001C to U+001F and U+0085. So the summary's cleaning names JavaScript's set.
JS_SPACE = "\t\n\x0b\x0c\r \xa0\u1680\u2000-\u200a\u2028\u2029\u202f\u205f\u3000\ufeff"
BLANK_RUN = re.compile("\n(?:[" + JS_SPACE.replace("\n", "") + "]*\n)+")   # blank or whitespace-only lines: cleanSummary
_JS_LEAD = re.compile("\\A[" + JS_SPACE + "]+")
_JS_TAIL = re.compile("[" + JS_SPACE + "]+\\Z")


def schema():
    with open(os.path.join(LIB, "asks.schema.json"), encoding="utf-8") as f:
        return json.load(f)


def container(data):
    """The list of ask objects in a parsed body: a JSON array, or an object with an `asks` array."""
    items = data.get("asks") if isinstance(data, dict) else data
    if not isinstance(items, list):
        raise ValueError("not a list")
    return items


def level_of(it):
    """The ask's level, or None when it names one that does not exist (the ask is then rejected).
    Missing or null: "needed", or "blocking" for a legacy `"blocking": true`. Case and surrounding
    space are ignored ("Blocking " is blocking); anything else ("urgent", 2, "") is unknown."""
    lv = it.get("level")
    if lv is None:
        return "blocking" if it.get("blocking") is True else DEFAULT_LEVEL
    if isinstance(lv, str) and lv.strip().lower() in LEVELS:
        return lv.strip().lower()
    return None


def summary_of(it):
    """The ask's `summary`, normalised, or None when it has none. Line breaks are kept (CR LF and a lone CR
    read as LF), every run of blank lines (whitespace-only lines among them) becomes one empty line, leading
    and trailing whitespace goes, then the text is cut at MAX_SUMMARY characters, counted as code points
    (and trailing whitespace dropped again). Whitespace is JavaScript's (JS_SPACE: U+FEFF counts). Not a
    string, or empty after that: None (no summary; the key is left out). store.js cleanSummary applies the
    same steps (the store trusts no producer):
    s.replace(/\\r\\n?/g, "\\n").replace(/\\n(?:[^\\S\\n]*\\n)+/g, "\\n\\n").trim(), then the cut."""
    s = it.get("summary") if isinstance(it, dict) else None
    if not isinstance(s, str):
        return None
    return _JS_TAIL.sub("", summary_text(s)[:MAX_SUMMARY]) or None


def summary_text(s):
    """summary_of's steps before the cut (a caller can tell whether the cut took anything)."""
    s = BLANK_RUN.sub("\n\n", s.replace("\r\n", "\n").replace("\r", "\n"))
    return _JS_TAIL.sub("", _JS_LEAD.sub("", s))


def options_of(raw, leads=False):
    """(labels, leads_to, problems) of an ask's `options` (docs/design/Asks.md 16). Without `leads` (a block, the
    extractor): the strings that are not blank, squashed, the first MAX_OPTIONS; nothing else is read, leads_to is
    None and problems empty, as before. With `leads` (the tool): an entry is a label (a string) or {"label",
    "leads_to"}; one that is neither a string nor an object, or has no label (a blank string, an object whose
    label is missing, blank or not a string), is dropped and said in `problems` ("option M has no label, dropped",
    M its place as sent); a leads_to is squashed to one line and cut at MAX_LEADS_TO (said), one that is not a
    string is left out (said). leads_to is a list as long as the labels, "" where an option has none, or None
    when no option has one (so a declaration of labels alone gives exactly what it gave before)."""
    if not isinstance(raw, list):
        return [], None, []
    if not leads:
        return [squash(o) for o in raw if isinstance(o, str) and o.strip()][:MAX_OPTIONS], None, []
    pairs, problems = [], []
    for m, o in enumerate(raw, 1):
        if isinstance(o, str):
            label, cons = o, None
        elif isinstance(o, dict):
            label, cons = o.get("label"), o.get("leads_to")
        else:
            problems.append(f"option {m} is neither a string nor an object, dropped")
            continue
        if not isinstance(label, str) or not label.strip():
            problems.append(f"option {m} has no label, dropped")
            continue
        lead = ""
        if isinstance(cons, str):
            lead = squash(cons)
            if len(lead) > MAX_LEADS_TO:
                lead = lead[:MAX_LEADS_TO].rstrip()
                problems.append(f"option {m}'s leads_to cut at {MAX_LEADS_TO} characters")
        elif cons is not None:
            problems.append(f"option {m}'s leads_to is not a string, left out")
        pairs.append((squash(label), lead))
    pairs = pairs[:MAX_OPTIONS]
    labels = [p[0] for p in pairs]
    return labels, ([p[1] for p in pairs] if any(p[1] for p in pairs) else None), problems


def checklist_of(raw):
    """(lines, types, problems) of an ask's `checklist` (docs/design/Asks.md 17 and 22), the tool's alone. None or
    missing: (None, None, []), none brought (the store keeps the item's own). Not a list: None, said. An empty list:
    ([], None, []), the item's checklist goes. Else an entry is a line (a string) or {"line", "type"} (Asks.md 22);
    one that is neither, or an object whose `line` is missing or not a string, or a line that is blank, is dropped
    (said; M its place as sent); each line kept is squashed to one line and cut at MAX_CHECKLIST_LINE (said); the
    first MAX_CHECKLIST lines are kept (said when there were more); fewer than MIN_CHECKLIST left: None, said (a
    single line is the ask itself). A line's type is its object's `type` when that is one of CHECKLIST_TYPES; a
    string line, or a type that is missing or null, is "text"; any other value reads as "text" and is said. Each
    type is paired with its line before any drop or cut, so types[i] is always lines[i]'s. `types` is None unless
    at least one kept line is not text (so a checklist of plain lines gives exactly what it gave before). ledgr
    guesses no type from a line's words. Never a refusal."""
    if raw is None:
        return None, None, []
    if not isinstance(raw, list):
        return None, None, ["checklist is not a list, left out"]
    if not raw:
        return [], None, []
    pairs, problems = [], []
    for m, s in enumerate(raw, 1):
        t = None                                 # a string line has no type: text
        if isinstance(s, dict):
            t, s = s.get("type"), s.get("line")
            if not isinstance(s, str):
                problems.append(f"checklist line {m} is an object without a line, dropped")
                continue
        elif not isinstance(s, str):
            problems.append(f"checklist line {m} is neither a string nor an object, dropped")
            continue
        line = squash(s)
        if not line:
            problems.append(f"checklist line {m} is blank, dropped")
            continue
        kind = t if isinstance(t, str) and t in CHECKLIST_TYPES else "text"
        if t is not None and kind != t:
            problems.append(f"checklist line {m}: unknown type {repr(t)[:40]}, read as text")
        if len(line) > MAX_CHECKLIST_LINE:
            line = line[:MAX_CHECKLIST_LINE].rstrip()
            problems.append(f"checklist line {m} cut at {MAX_CHECKLIST_LINE} characters")
        pairs.append((line, kind))
    if len(pairs) > MAX_CHECKLIST:
        pairs = pairs[:MAX_CHECKLIST]
        problems.append(f"checklist cut to its first {MAX_CHECKLIST} lines")
    if len(pairs) < MIN_CHECKLIST:
        problems.append("checklist dropped: a single line is the ask itself" if pairs else "checklist dropped: no line has text")
        return None, None, problems
    types = [k for _, k in pairs]
    return [p[0] for p in pairs], (types if any(k != "text" for k in types) else None), problems


def validate(items, prose, origin, known=None, rejected=None, leads=False, notes=None, checklist=False):
    """Normalise raw ask objects. Drops items without a non-empty string `text`, and items whose
    `level` is not blocking, needed or optional (a reason per drop goes to `rejected`, a list, when
    given); a quote is kept only if it is a whitespace-normalised substring of `prose`. `known` maps
    the handles shown to the model to {"id", "status"}; a repeat_of outside it is dropped (never
    trust an invented id). `summary` is kept as summary_of() gives it, and left out when there is
    none (a missing summary never drops an ask here). Options as options_of(…, leads) reads them:
    `leads_to` beside the labels only with `leads` and only when an option has one; what options_of
    says of them goes to `notes`, a list, when given (one string per problem, every item's). With
    `checklist` (the tool), `checklist` as checklist_of reads it, the key only when it gives a list (its
    problems to `notes` too), and `checklist_types` beside it only when the list is not empty and a line is not
    text (Asks.md 22); without it neither key is ever read (a block, the extractor)."""
    known = known or {}
    norm_prose = squash(prose)
    out = []
    for i, it in enumerate(items[:MAX_ASKS]):
        if not isinstance(it, dict) or not isinstance(it.get("text"), str) or not it["text"].strip():
            continue
        level = level_of(it)
        if level is None:
            if rejected is not None:
                rejected.append(f"ask {i + 1}: unknown level {it.get('level')!r}")
            continue
        text = squash(it["text"])[:MAX_TEXT]
        opts, cons, problems = options_of(it.get("options"), leads)
        lines, line_types, line_problems = checklist_of(it.get("checklist")) if checklist else (None, None, [])
        if notes is not None:
            notes.extend(problems)
            notes.extend(line_problems)
        rec = it.get("recommended")
        rec = squash(rec) if isinstance(rec, str) else None
        q = it.get("quote") if isinstance(it.get("quote"), str) else None
        q = q if q and squash(q) and squash(q) in norm_prose else None
        if q and len(q) > MAX_QUOTE:
            q = q[:MAX_QUOTE]
        rep = it.get("repeat_of")
        rep = rep.strip() if isinstance(rep, str) and HANDLE.match(rep.strip()) and rep.strip() in known else None
        summ = summary_of(it)
        out.append({
            "text": text,
            "kind": it.get("kind") if it.get("kind") in KINDS else "do",
            "level": level,
            "options": opts,
            "recommended": rec if rec in opts else None,
            "blocking": level == "blocking",
            "quote": q,
            "repeat_of": (known[rep].get("id") or rep) if rep else None,
            "repeat_of_handle": rep,
            "hash": passage_hash(q or text),
            "origin": origin,
        })
        if summ:
            out[-1]["summary"] = summ
        if cons is not None:
            out[-1]["leads_to"] = cons
        if lines is not None:
            out[-1]["checklist"] = lines
            if lines and line_types:
                out[-1]["checklist_types"] = line_types
    return out


def parse_json_text(text):
    """Parse a model's JSON reply. Tolerates a ```json fence around it (some providers add one)."""
    t = (text or "").strip()
    m = re.match(r"^```[A-Za-z0-9_-]*[ \t]*\n(.*)\n```\s*$", t, re.S)
    if m:
        t = m.group(1)
    return json.loads(t)


def norm_key(s):
    """Spec 3.4 norm(), the same rule as store.js norm(): strip markdown and list numbering,
    lower-case, collapse whitespace, drop trailing punctuation, first 160 characters."""
    s = re.sub(r"(?m)^\s*(?:\d+[.)]|[-*+])\s+", "", s or "")
    s = re.sub(r"[`*_~>#]+", "", s).lower()
    s = re.sub(r"\s+", " ", s).strip()
    s = re.sub(r"[\s.,;:!?]+$", "", s)
    return s[:160]
