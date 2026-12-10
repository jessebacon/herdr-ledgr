"""ledgr's hand-back text test (docs/design/Asks.md 19.3): does a reply that declared nothing read like a request
to the user? Pure: no I/O, no ledgr import, the standard library only. Agent-neutral; the Claude Code adapter's Stop
hook (adapters/claude/claude_hook.py `handback`) calls it only with config extract.mode "agent".

looks_like_ask(text) -> {"fire": bool, "why": "need" | "question" | "", "sentence": str}
  What it reads, bounded first (`bounded`): the last SCAN_MAX characters, with every run of one character longer
  than RUN_MAX cut to RUN_MAX; of what is left, the last SENTENCES_MAX sentences.
  Before testing, the text loses (`clean`): fenced blocks (``` or ~~~, closed or running to the end), indented code
  (a run of lines indented four spaces or a tab after a blank line, not a list's), block-quote lines, table rows,
  the closing pointer line (trailing lines that begin "ledgr:"), and within a line inline code, double-quoted spans
  and links' URLs (masked to the same length, so the sentence shown is the reply's own words). Then two rules, on
  each sentence's lower-cased masked form (`units`, `sentences`):
  - need: anywhere, a sentence that states a need of the user (NEED: "I need you to send", "I still need your
    call", "a few things need you", "please confirm", "I cannot continue until you choose", "waiting for your
    go-ahead", "could you send", "send me that output", "let me know which", "what I'll change, once you
    confirm", "if you're able to share"), unless it says no need (NO_NEED) or reads as an offer, a later step or a
    wait on a process (NOT_NOW). The last such sentence is the one returned.
  - question: in the closing part (the last CLOSING sentences), a sentence ending in "?", of at least QUESTION_WORDS
    words, the last of its paragraph or list item (or followed there only by a recommendation), that is not an
    offer or a courtesy (OFFER_Q, OFFER_ANY: "Want me to also add the tests?", "Would you like a summary?",
    "Should I also tidy the menu page?", "Sound good?", "What do you think?", "Anything else?") and not
    rhetorical (RHETORIC). A request for a go-ahead is not an offer: one to go ahead or proceed (GO_AHEAD), and one
    that names a step that cannot be undone (PERMIT then STEPS: "Can I delete the old starters table?"), unless it
    offers more ("also", "too", "as well").
  It errs to silence: a miss costs one undeclared ask the person still reads in the reply; a false fire costs the
  main model's tokens and a later turn end. Text under MIN_CHARS never fires.
  Its cost is linear in what it reads, by construction: inline code is found by a pass over the runs of backticks
  (`_code_spans`), a sentence's end by a pass over the runs of . ! ? (`_ends`), a question's trailing marks by
  rstrip; every other pattern either has no repetition that can fail and retry (anchored, or a run of one class
  read once) or bounds its gap ({0,80}, {0,6}) and runs on one sentence. And what it reads is bounded (SCAN_MAX,
  RUN_MAX, SENTENCES_MAX), so no input costs more than a few tens of milliseconds (tests/test_handback.py holds
  the shapes that once took seconds under 200 ms).
has_block(text): a ledgr-asks block opens anywhere in the text (parse_block's two openings, closed or not): the
  agent addressed ledgr, so the Stop is never handed back (19.2, 5). Linear: its patterns are anchored at a line.
fill(template, sentence): the hand-back text with {sentence} replaced wherever it stands (19.4): the sentence
  squashed, its double quotes made single, cut at SENTENCE_MAX characters.
"""
import re

MIN_CHARS = 40              # ledgr_extract.MIN_CHARS (a reply shorter than this asks nothing; test_handback holds them equal)
SCAN_MAX = 20000            # the last characters read (an ask is at a reply's end; the bound keeps the cost fixed)
RUN_MAX = 16                # a run of one character longer than this is cut to this many before anything reads it
SENTENCES_MAX = 300         # the last sentences read (the need rule reads no further back)
CODE_MAX = 400              # inline code: at most this many characters between its opening and closing backticks
SENTENCE_MAX = 160          # the sentence in the hand-back text (Asks.md 19.4)
CLOSING = 3                 # the closing part: this many last sentences of what is left
QUESTION_WORDS = 3          # a question shorter than this ("Thoughts?", "Ready to go?") is a courtesy or a heading

# parse_block's openings (OPEN, OPEN_XML); test_handback holds them equal to parse_block's.
BLOCK_OPEN = re.compile(r"^ {0,3}(`{3,}|~{3,})[ \t]*" + re.escape("ledgr-asks") + r"[ \t]*$", re.M)
BLOCK_OPEN_XML = re.compile(r"^ {0,3}<" + re.escape("ledgr-asks") + r">[ \t]*$", re.M)

RUN = re.compile(r"(.)\1{%d,}" % RUN_MAX, re.S)            # a run of one character, longer than RUN_MAX
FENCE_OPEN = re.compile(r"^ {0,3}(`{3,}|~{3,})")          # ledgr_extract.FENCE_OPEN
QUOTE_LINE = re.compile(r"^ {0,3}>")                       # ledgr_extract.QUOTE_LINE
TABLE_LINE = re.compile(r"^\s*\|")
POINTER_LINE = re.compile(r"^[\s*_`>]*ledgr\s*:", re.I)
INDENTED = re.compile(r"^(?: {4}|\t)")
LIST_ITEM = re.compile(r"^\s*(?:[-*+\u2022]|\d{1,3}[.)])\s+")
HEADING = re.compile(r"^\s{0,3}#{1,6}\s")
TICKS = re.compile(r"`+")                                  # inline code's runs (_code_spans pairs them)
# A body that cannot hold its own delimiter: each scan stops at the next one, so the scans do not overlap.
QUOTED = re.compile(r'"[^"\n]{1,300}?"|\u201c[^\u201c\u201d\n]{1,300}?\u201d')
LINK_URL = re.compile(r"\]\([^()\]\s]{1,500}\)|<https?://[^<>\s]{1,500}>|https?://[^\s)>\]]{1,500}")
TERMS = re.compile(r"[.!?]+")                              # a sentence ends after a run of these (_ends)
CLOSERS = re.compile(r"[)\"'\u2019\u201d*_\]]*")            # ... and any closing marks, before whitespace
TRAIL_CHARS = " *_)]\"'\u2019\u201d"                       # a question's trailing marks (rstrip; the sentence is squashed)
LEAD = re.compile(r"[\s>*_#\-+\u2022]*(?:\d{1,3}[.)]\s+)?[\s*_]*")   # matched at a sentence's start
WORD = re.compile(r"[a-z0-9][a-z0-9'-]*")

NEED = (
    # "I need you to send", "I still need your call", "I need the price list from you", "what I need from you"
    re.compile(r"\b(?:i|we)(?: still| really| also| first| just| now| only)? need (?:you\b|your\b|(?:[a-z0-9'-]+ ){0,6}?from you\b)"),
    # "a few things need you", "one thing needs you", "this needs your sign-off"
    re.compile(r"\b(?:thing|things|item|items|step|steps|this|that|these|those|it|which) needs? (?:you\b|your (?:input|answer|"
               r"call|decision|sign-?off|approval|go-?ahead|review|ok|okay|confirmation|choice|pick|word|eyes|help)\b)"),
    # "please confirm the launch date", "so please kick it off", "before this ships, please open", "(please confirm
    # the date)", "ready\u2014please confirm"; not a courtesy or a status ("please find the summary below", "please wait")
    re.compile(r"(?:^|[,;:] |[(\u2014\u2013] ?|\b(?:and|so|then|but|now|first|also|meanwhile|next) )please (?!let me know\b|"
               r"feel free\b|note\b|ignore\b|disregard\b|see\b|refer\b|keep in mind\b|bear in mind\b|be aware\b|"
               r"do not hesitate\b|don't hesitate\b|excuse\b|forgive\b|enjoy\b|wait\b|bear with\b|hold on\b|stand by\b|"
               r"be patient\b|remember that\b|find\b[^.?!]{0,80}?\b(?:below|above|attached|enclosed|here)\b)[a-z]"),
    # "I cannot continue until you choose a flour", "I can't publish the menu without your sign-off" (not "couldn't":
    # "I couldn't reproduce it before you pointed me to the log" tells what happened)
    re.compile(r"\b(?:i|we) (?:can't|cannot|can not|won't be able to|am unable to|are unable to)\b[^.?!]{0,80}?"
               r"\b(?:until|unless|without|before) (?:you|your)\b"),
    re.compile(r"\b(?:i'm|i am|we're|we are) (?:unable to|not able to)\b[^.?!]{0,80}?\b(?:until|unless|without|before) (?:you|your)\b"),
    # "I'm blocked on your answer", "I'm waiting for your go-ahead" (a wait on a process is NOT_NOW's)
    re.compile(r"\b(?:i'm|i am|we're|we are) (?:still )?(?:blocked|stuck|waiting)(?: on| for| until| by)? (?:you|your)\b"),
    re.compile(r"\bblocked (?:on|by|until) (?:you|your)\b"),
    # "could you send me the price list?", "can you confirm the date?"
    re.compile(r"\b(?:can|could|would|will) you(?: please)?(?: also)? (?:send|share|provide|confirm|check|run|approve|grant|give|"
               r"tell|pick|choose|decide|review|look at|look over|add|create|sign|paste|forward|upload|test|try|verify|restart|"
               r"install|open|post|reply|answer|enable|invite|merge|deploy|let me know (?:which|whether))\b"),
    # "send me that output", "tell me which flour", at the start of a sentence (CORE); not "give me a moment", "send
    # me a message if anything breaks"
    re.compile(r"^(?:and |then |also |now |so )?(?:send|give|paste|forward|share) me\b(?! a (?:moment|minute|second|sec|bit|"
               r"few|couple|message|note|line|ping|shout|call|heads-up)\b| (?:some|more|a little) time\b)"),
    re.compile(r"^(?:and |then |also |now |so )?tell me (?:which|whether)\b"),
    # "let me know which template to use" (never "let me know if you have questions")
    re.compile(r"\blet me know (?:which|whether)\b(?! you(?:'d| would)? (?:like|want|prefer) me\b)"),
    # "Two things before I apply it:", "one thing for you:"
    re.compile(r"^(?:one|two|three|four|five|a few|a couple of|several|some) (?:more )?(?:things?|items?|questions?|decisions?|steps?) "
               r"(?:before i\b|for you\b|from you\b|i need\b|need you\b|needs you\b)"),
    # "If you're able to share the connection string, I'd be happy to apply it"
    re.compile(r"\bif you(?:'re| are) able to (?:share|send|provide|give|grant|paste|confirm|run|check)\b"),
    re.compile(r"\bif you (?:can|could) (?:share|send|provide|give|grant|paste)\b"),
)
# "What I'll change, once you confirm:" (only with the agent's own next step in the same sentence)
ONCE_YOU = re.compile(r"\b(?:once|after|as soon as|when) you(?:'ve| have)? (?:confirm|confirmed|approve|approved|okay|ok|"
                      r"give (?:me )?the go-?ahead|given (?:me )?the go-?ahead|say (?:go|yes)|sign off|signed off)\b")
ONCE_I = re.compile(r"\bi(?:'ll| will|'m ready to| am ready to| can| would)\b")
# A sentence that says there is no need ("nothing is required from you", "you don't need to do anything").
NO_NEED = re.compile(r"\b(?:no need|(?:do|does|did)(?:n't| not) need|nothing (?:else |more )?(?:is |'s )?(?:needed|required)|"
                     r"not needed|no action|nothing (?:more |else )?(?:for|from) you|need you to (?:know|be aware))")
# An offer, a condition the agent hands back, a later step, or a wait on a process ("I'm waiting for your CI run to
# finish"): never a need now.
NOT_NOW = re.compile(r"\bif you(?:'d| would)? (?:like|want|prefer|wish)\b|\b(?:want|like) me to\b|\bi can also\b|"
                     r"\b(?:i'll|i will|you'll|you will|we'll|we will) need\b|\bat some point\b|\beventually\b|"
                     r"\bin the future\b|\bnext time\b|\blater on\b|"
                     r"\bif (?:anything|something|it|this|that) (?:else )?(?:breaks|fails|goes wrong|comes up|changes|happens)\b|"
                     r"\bwaiting (?:on|for|until) (?:your|the|my|our) (?!(?:go-?ahead|answer|approval|sign-?off|ok|okay|"
                     r"decision|call|word|input|review|reply|response|confirmation|permission|choice|pick|feedback)\b)"
                     r"(?:[a-z0-9'-]+ ){0,3}?to (?:finish|complete|end|pass|fail|land|succeed|return|come back|go green|"
                     r"be done|wrap up|time out|settle)\b")

# A question that offers, checks in, or is a courtesy (on CORE, the sentence without its list mark and markup).
OFFER_Q = re.compile(
    r"^(?:(?:so|and|also|or|then|ok|okay|alright),? )?(?:do you want me\b|want me\b|would you like\b|would you prefer (?:that )?i\b|"
    r"should i\b|shall i\b|shall we\b|should we\b|can i\b|could i\b|may i\b|is it (?:ok|okay|alright|fine) (?:if|for me)\b|"
    r"how about\b|what about\b|want (?:a|an|the|it|that|this|those|these|more|me|us|to)\b|need (?:anything|me|a|an|the|more)\b|"
    r"anything else\b|any (?:other |more |further )?(?:questions|objections|thoughts|concerns|issues|feedback)\b|"
    r"(?:does|did) (?:this|that|it|everything|these|those) (?:make sense|work|help|look|sound|seem|match|answer|cover|fit|read)\b|"
    r"(?:sound|sounds|look|looks|seem|seems) (?:good|right|ok|okay|reasonable|fine)\b|makes? sense\b|"
    r"ready\b|thoughts\b|questions\b|is there anything\b|is (?:that|this) (?:ok|okay|alright|fine|what you)\b|happy with\b|"
    r"good to go\b|all good\b|any luck\b|what do you (?:think|reckon|make of)\b|"
    r"how (?:does|do|did) (?:this|that|it|everything|these|those|they) (?:sound|look|seem|feel|read)\b|"
    r"did i (?:miss|forget|overlook|leave out) (?:anything|something)\b|"
    r"(?:are|is) (?:you|everyone) (?:happy|ok|okay|fine|good|comfortable) with\b|"
    r"(?:would|will|could) (?:this|that|it) work\b)")
# A request for a go-ahead before a step ("Shall I proceed with the migration?", "OK to go ahead?") is an ask, not an
# offer, unless it offers more ("also", "too").
GO_AHEAD = re.compile(r"^(?:(?:so|and|then),? )?(?:(?:should|shall|can|may) i|(?:is it )?(?:ok|okay|fine|alright) (?:for me )?to) "
                      r"(?:go ahead|proceed)\b(?!.{0,80}\b(?:also|too|as well)\b)")
# So is one that asks leave for a step that cannot be undone ("Can I delete the old starters table?", "May I force-push
# the menu branch?", "Should I continue with deleting the old table?"): PERMIT at the start (after at most one short
# lead-in clause), then within STEP_REACH characters a word of STEPS, and no "also", "too" or "as well" in it (ALSO).
# STEPS, written down (Asks.md 19.3): delete, drop, remove, overwrite, wipe, reset, force, push, deploy, publish,
# release, merge, send, migrate, pay, in their forms; not followed by "you" or "over" ("Should I send you a summary?"
# offers). "Want me to ...", "Would you like me to ..." stay offers (OFFER_Q), whatever step they name.
PERMIT = re.compile(r"^(?:[^,?]{0,60}, )?(?:(?:so|and|then|ok|okay|alright),? )?(?:(?:should|shall|can|could|may) (?:i|we)"
                    r"(?! help\b| assist\b| show\b| get you\b)|is it (?:ok|okay|fine|alright|safe) (?:if (?:i|we)|for (?:me|us) to|to)|"
                    r"(?:ok|okay|fine|alright|safe) (?:for (?:me|us) )?to)\b")
STEPS = re.compile(r"\b(?:delete|deletes|deleting|deleted|drop|drops|dropping|dropped|remove|removes|removing|removed|"
                   r"overwrite|overwrites|overwriting|overwrote|overwritten|wipe|wipes|wiping|wiped|reset|resets|resetting|"
                   r"force|forces|forcing|forced|push|pushes|pushing|pushed|deploy|deploys|deploying|deployed|"
                   r"publish|publishes|publishing|published|release|releases|releasing|released|merge|merges|merging|merged|"
                   r"send|sends|sending|sent|migrate|migrates|migrating|migrated|pay|pays|paying|paid)\b(?! you\b| over\b)")
STEP_REACH = 120
ALSO = re.compile(r"\b(?:also|too|as well)\b")
OFFER_ANY = re.compile(r"\b(?:want|like) me to\b|\bif you(?:'d| would)? like\b|\bif you want\b|\bshould i also\b|\bi can also\b|"
                       r"\bwant me to\b|\bshall i\b")
RHETORIC = re.compile(r"^(?:why\b|how come\b|what if\b|what's next\b|what is next\b|what now\b|what changed\b|what's left\b|"
                      r"what is left\b|the (?:result|catch|fix|cause|upshot)\b)")
# After a question, in the same paragraph: a recommendation keeps it the closing question.
RECOMMEND = re.compile(r"^(?:i(?:'d| would)? (?:recommend|suggest|lean|go with|prefer|pick|vote)|my (?:recommendation|suggestion|"
                       r"pick|vote|preference|default)|(?:either|both) (?:works|is fine|are fine|would work)|i recommend)\b")


def bounded(text):
    """What the test reads: the last SCAN_MAX characters (from the first line break within the first 2,000 of them,
    so it starts at a line), every run of one character longer than RUN_MAX cut to RUN_MAX."""
    if len(text) > SCAN_MAX:
        cut = text[-SCAN_MAX:]
        nl = cut.find("\n")
        text = cut[nl + 1:] if 0 <= nl < 2000 else cut
    return RUN.sub(lambda m: m.group(1) * RUN_MAX, text)


def _code_spans(line):
    """[(a, b)] of the line's inline code: a run of n backticks up to the next run of exactly n, with at most
    CODE_MAX characters between; a run with no such partner is literal. One pass over the runs (the next run of each
    length found from the right first), so its cost is linear in the line."""
    runs = [m.span() for m in TICKS.finditer(line)]
    if len(runs) < 2:
        return []
    partner, seen = [None] * len(runs), {}
    for i in range(len(runs) - 1, -1, -1):
        n = runs[i][1] - runs[i][0]
        partner[i] = seen.get(n)
        seen[n] = i
    out, i = [], 0
    while i < len(runs):
        j = partner[i]
        if j is not None and runs[j][0] - runs[i][1] <= CODE_MAX:
            out.append((runs[i][0], runs[j][1]))
            i = j + 1
        else:
            i += 1
    return out


def _mask(line):
    """`line` with inline code, double-quoted spans and links' URLs replaced by spaces, the same length."""
    out = list(line)
    for a, b in _code_spans(line):
        out[a:b] = " " * (b - a)
    for rx in (QUOTED, LINK_URL):
        for m in rx.finditer("".join(out)):
            a, b = m.span()
            if rx is LINK_URL and m.group(0).startswith("]("):
                a += 1                                   # keep the "]": the label stays words
            out[a:b] = " " * (b - a)
    s = "".join(out).replace("*", " ").replace("\u2019", "'").replace("\u2018", "'")
    return s


def clean(text):
    """[(line, masked line)] of the text left once code, quotes, tables and the closing pointer line are gone, in
    order; a blank line is ("", "")."""
    lines = (text or "").replace("\r\n", "\n").replace("\r", "\n").split("\n")
    out, close, prev_blank, in_list, in_code = [], None, True, False, False
    blank = ("", "")
    for line in lines:
        if close is not None:                             # inside a fence: dropped up to its closing line
            if close.match(line):
                close = None
            continue
        m = FENCE_OPEN.match(line)
        if m:
            close = re.compile(r"^ {0,3}" + re.escape(m.group(1)[0]) + "{" + str(len(m.group(1))) + r",}[ \t]*$")
            out.append(blank)
            prev_blank, in_list, in_code = True, False, False
            continue
        if not line.strip():
            out.append(blank)
            prev_blank = True
            continue
        indented = bool(INDENTED.match(line))
        if in_code and indented:                          # indented code goes on
            continue
        in_code = False
        if indented and prev_blank and not in_list and not LIST_ITEM.match(line):
            in_code = True                                # indented code: a run after a blank line, not a list's
            out.append(blank)
            continue
        if QUOTE_LINE.match(line) or TABLE_LINE.match(line):
            out.append(blank)
            prev_blank = True
            continue
        if LIST_ITEM.match(line):
            in_list = True
        elif not indented and prev_blank:
            in_list = False                               # a paragraph at the margin after a blank line ends a list
        prev_blank = False
        out.append((line, _mask(line)))
    while out and not out[-1][0].strip():
        out.pop()
    while out and POINTER_LINE.match(out[-1][0]):         # the closing pointer line(s)
        out.pop()
        while out and not out[-1][0].strip():
            out.pop()
    return out


def units(pairs):
    """Paragraphs and list items: [(text, masked, heading)], a list item or a heading starting a unit of its own and
    a following plain line continuing it (the lines joined once, at the end)."""
    out, cur = [], None
    for line, masked in pairs:
        if not line.strip():
            cur = None
            continue
        a, b = len(line) - len(line.lstrip()), len(line.rstrip())   # the same cut on both: they stay aligned
        line, masked = line[a:b], masked[a:b]
        head = bool(HEADING.match(line))
        if cur is None or head or LIST_ITEM.match(line) or cur[2]:
            cur = [[line], [masked], head]
            out.append(cur)
        else:
            cur[0].append(line)
            cur[1].append(masked)
    return [(" ".join(t), " ".join(m), h) for t, m, h in out]


def _ends(masked, start):
    """Where the masked unit's sentences end, from `start`: after a run of . ! ? and any closing marks, when
    whitespace follows. Each run of terminators, and the closing marks after it, is read once."""
    out, n = [], len(masked)
    for m in TERMS.finditer(masked, start):
        e = CLOSERS.match(masked, m.end()).end()
        if e < n and masked[e].isspace():
            out.append(e)
    return out


def _parts(text, masked):
    """A unit's sentences, [(sentence, masked)]: shown without its list mark, leading markup or bold marks."""
    cuts, start = [], LEAD.match(masked).end()            # past the unit's list mark ("1. " is not a sentence)
    for e in _ends(masked, start):
        cuts.append((start, e))
        start = e
    if start < len(masked):
        cuts.append((start, len(masked)))
    parts = []
    for a, b in cuts:
        a += LEAD.match(masked, a).end() - a               # without its list mark and leading markup
        if masked[a:b].strip():
            parts.append((text[a:b].replace("**", "").replace("__", "").strip(), masked[a:b].strip()))
    return parts


def sentences(unit_list, limit=SENTENCES_MAX):
    """[(sentence, masked, unit index, last in its unit, heading, (its unit's [(sentence, masked)], its index))], in
    order: the last `limit` sentences only (units are cut from the last one back, and none before is read; a limit of
    None or 0 reads them all)."""
    got, n = [], 0
    for ui in range(len(unit_list) - 1, -1, -1):
        text, masked, head = unit_list[ui]
        parts = _parts(text, masked)
        got.append((ui, head, parts))
        n += len(parts)
        if limit and n >= limit:
            break
    out = []
    for ui, head, parts in reversed(got):
        for i, (t, mk) in enumerate(parts):
            out.append((t, mk, ui, i == len(parts) - 1, head, (parts, i)))
    return out[-limit:] if limit else out


def _core(masked):
    """The lower-cased masked sentence without its list mark and leading markup."""
    s = masked.lower()
    return s[LEAD.match(s).end():].strip()


def needs(masked):
    """True when the masked sentence states a need of the user (19.3's need rule)."""
    core = _core(" ".join(masked.lower().split()))
    if NO_NEED.search(core) or NOT_NOW.search(core):
        return False
    if any(rx.search(core) for rx in NEED):
        return True
    return bool(ONCE_YOU.search(core) and ONCE_I.search(core))


def asks_leave(core):
    """True when the question asks leave for a step: to go ahead or proceed (GO_AHEAD), or a step of STEPS that
    cannot be undone (PERMIT), and offers nothing more (ALSO)."""
    if GO_AHEAD.match(core):
        return True
    m = PERMIT.match(core)
    return bool(m and STEPS.search(core, m.end(), m.end() + STEP_REACH) and not ALSO.search(core))


def asks_question(masked, last_in_unit, after=()):
    """True when the masked sentence is a question put to the user (19.3's question rule): it ends in "?", has at
    least QUESTION_WORDS words, is not an offer, a courtesy or rhetorical (a request for leave to go ahead, or for a
    step that cannot be undone, is not an offer: asks_leave), and is the last sentence of its paragraph or list item,
    or is followed there only by a recommendation."""
    s = " ".join(masked.lower().split())
    if not s.rstrip(TRAIL_CHARS).endswith("?"):
        return False
    core = _core(s)
    if len(WORD.findall(core)) < QUESTION_WORDS:
        return False
    if RHETORIC.search(core) or NO_NEED.search(core):
        return False
    if not asks_leave(core) and (OFFER_Q.search(core) or OFFER_ANY.search(core)):
        return False
    if not last_in_unit and not all(RECOMMEND.search(_core(mk)) for _, mk in after):
        return False
    return True


def looks_like_ask(text):
    """{"fire", "why", "sentence"}: see the module's doc."""
    quiet = {"fire": False, "why": "", "sentence": ""}
    if not isinstance(text, str) or len(text.strip()) < MIN_CHARS:
        return quiet
    sents = sentences(units(clean(bounded(text))))
    hit = None
    for t, mk, _ui, _last, _head, _after in sents:
        if needs(mk):
            hit = t
    if hit is not None:
        return {"fire": True, "why": "need", "sentence": hit}
    body = [x for x in sents if not x[4]]                 # headings are not the closing question
    for t, mk, _ui, last, _head, (parts, i) in reversed(body[-CLOSING:]):
        if asks_question(mk, last, parts[i + 1:]):
            return {"fire": True, "why": "question", "sentence": t}
    return quiet


def has_block(text):
    """True when a ledgr-asks block opens anywhere in the text (closed, parsed or not)."""
    return bool(text) and bool(BLOCK_OPEN.search(text) or BLOCK_OPEN_XML.search(text))


def fill(template, sentence):
    """The hand-back text: `template` with every {sentence} replaced by the sentence squashed, its double quotes made
    single, cut at SENTENCE_MAX characters (an ellipsis ends a cut one)."""
    s = " ".join(str(sentence or "").split())
    s = s.replace('"', "'").replace("\u201c", "'").replace("\u201d", "'")
    if len(s) > SENTENCE_MAX:
        s = s[:SENTENCE_MAX - 1].rstrip() + "\u2026"
    return str(template or "").replace("{sentence}", s)
