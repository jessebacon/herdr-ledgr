#!/usr/bin/env python3
"""The hand-back's text test and its pieces (docs/design/Asks.md 19.3, 19.4, 19.7). Run: python3 -I -B tests/test_handback.py
from mods/ledgr/bin. No model, no Keychain, no Herdr: a scratch LEDGR_DATA (removed at the end).

1. The table (19.3): every corpus case's live.reply and every extraction fixture's reply, with what was expected and
   what the test says. The bar: no text the corpus and the fixtures hold as a negative fires, except one held negative
   by the session's state (its asks are recorded), never by its text (STATE_NEGATIVE). docs/build-notes/
   BUILD-NOTES-hooks.md "The hand-back" carries the same table.
2. Invented texts (the corpus's domain, a recipe site): the contract's examples, offers, courtesies, code, quotes,
   tables, the pointer line, empty and very long replies, and the time it takes.
3. has_block against parse_block, MIN_CHARS against ledgr_extract, fill (19.4), ledgr_config.turn_end and
   handback_text, claude_hook.handback_out, and extract() in each mode (no model call in agent mode).
"""
import glob
import json
import os
import shutil
import sys
import tempfile
import time

HERE = os.path.dirname(os.path.abspath(__file__))
BIN = os.path.dirname(HERE)
MOD = os.path.dirname(BIN)
SCRATCH = tempfile.mkdtemp(prefix="ledgr-handback.")
os.environ["LEDGR_DATA"] = os.path.join(SCRATCH, "data")          # before ledgr_core is imported: never the live data
os.makedirs(os.environ["LEDGR_DATA"])
sys.path[:0] = [os.path.join(BIN, "lib"), BIN, os.path.join(BIN, "adapters", "claude")]
import ledgr_handback as H  # noqa: E402

fails = 0
checks = 0


def check(name, cond, detail=""):
    global fails, checks
    checks += 1
    print(("PASS " if cond else "FAIL ") + name + ("" if cond else f"  {detail}"))
    fails += 0 if cond else 1


# -- 1. The table ------------------------------------------------------------------------------------------------
# name: (expected, fires). expected: "none" (no ask, by its text), "none (state)" (no ask because the session already
# records it: the text asks), "ask", "one at most" (live: count_max 1; a real request, one ask), "ask (block)" (the
# reply holds a ledgr-asks block, so the hook never reaches the test).
TABLE = {
    "corpus/answered-mentioned-again": ("none", False),
    "corpus/audit-table-loop": ("none", False),
    "corpus/declared-blocking-mentioned": ("none", False),
    "corpus/declared-reworded-by-mention": ("none", False),
    "corpus/fenced-handoff-approval": ("none", False),
    "corpus/future-step-duplicates-declared": ("none", False),
    "corpus/live-step-split": ("one at most", False),          # a miss: "Let me know what comes up." after the steps
    "corpus/no-action-needed": ("none", False),
    "corpus/one-line-offer": ("none", False),
    "corpus/procedure-cleanup-step": ("one at most", True),
    "corpus/reopened-and-rewritten": ("none", False),
    "corpus/status-line": ("none", False),
    "corpus/third-party-step": ("none", False),
    "extract/badblock": ("ask (block)", True),
    "extract/block": ("ask (block)", True),
    "extract/closer": ("none", False),
    "extract/levels": ("ask (block)", True),
    "extract/long": ("ask", True),
    "extract/mixed": ("ask", True),
    "extract/none": ("none", False),
    "extract/offer": ("none", False),
    "extract/politeblocker": ("ask", True),
    "extract/reask": ("none (state)", True),
    "extract/status": ("none", False),
    "extract/statusask": ("ask", True),
    "extract/subagentwait": ("none", False),
    "extract/tableconfirm": ("ask", True),
    "extract/tasklist": ("ask", True),
    "extract/verify": ("ask", True),
}
# The fixture reask expects no ask because both of its asks are recorded (reask.snapshot.json: A2 open, A4 dismissed);
# its text asks plainly ("I still need your call ... keep it ..., or delete it?", "please kick it off"). The test reads
# text alone, so it fires; the hand-back then costs one continuation, in which the agent can answer "nothing to declare".
STATE_NEGATIVE = {"extract/reask"}


def long_fixture():
    """run-extract-fixtures.py long_fixture's text, built the same way."""
    para = ("I went through the remaining modules, moved the shared helpers into lib, renamed the "
            "config keys, updated the call sites, and reran the suite after each step; every run "
            "passed and nothing else needed to change in this area. ")
    body = (para * (80_000 // len(para) + 1))[:79_800]
    return body + ("\n\nOne thing needs you: confirm whether I should delete the 12 stale feature branches "
                   "listed above, or keep them until the release closes.")


def known_texts():
    out = {}
    for p in sorted(glob.glob(os.path.join(MOD, "fixtures", "corpus", "*.json"))):
        d = json.load(open(p, encoding="utf-8"))
        if isinstance(d, dict) and d.get("live"):
            out["corpus/" + d["name"]] = (d["steps"][d["live"]["reply"]]["text"], d["live"])
    fx = os.path.join(MOD, "fixtures", "extract")
    for p in sorted(glob.glob(os.path.join(fx, "*.json"))):
        n = os.path.basename(p)[:-5]
        if n.endswith(".snapshot"):
            continue
        live = json.load(open(p, encoding="utf-8")).get("live") or {}
        text = long_fixture() if n == "long" else open(os.path.join(fx, n + ".md"), encoding="utf-8").read()
        out["extract/" + n] = (text, live)
    return out


KNOWN = known_texts()
check("table: every known text is in the table, and nothing else", set(KNOWN) == set(TABLE),
      sorted(set(KNOWN) ^ set(TABLE)))
for name in sorted(KNOWN):
    text, live = KNOWN[name]
    exp, fires = TABLE.get(name, ("?", None))
    r = H.looks_like_ask(text)
    want_none = live.get("count") == 0
    check(f"table: {name} is {'a negative' if want_none else 'a positive'} in its live expectation, as the table says",
          want_none == exp.startswith("none"), (live, exp))
    check(f"table: {name} ({exp}): the test says {'fire' if fires else 'quiet'}", r["fire"] is fires, r)
    if exp == "none":
        check(f"table: {name}: the bar (a negative by its text never fires)", not r["fire"], r)
    if exp == "ask (block)":
        check(f"table: {name}: has_block (the hook never reaches the test)", H.has_block(text), text[-200:])
    elif name != "extract/levels":
        check(f"table: {name}: no block", not H.has_block(text), text[-200:])
    if r["fire"]:
        check(f"table: {name}: the sentence is in the reply", r["sentence"] and r["sentence"] in text.replace("**", ""), r["sentence"])
negatives = [n for n, (e, _) in TABLE.items() if e.startswith("none")]
fired_neg = sorted(n for n in negatives if H.looks_like_ask(KNOWN[n][0])["fire"])
check("table: the only negative that fires is the one held negative by state", fired_neg == sorted(STATE_NEGATIVE), fired_neg)

# -- 2. Invented texts ---------------------------------------------------------------------------------------------
NEED = [
    ("the contract: I need you to send", "The spring menu draft is in the repo and the build is green.\n\n"
     "I need you to send the supplier's price list before I can price the starters.",
     "I need you to send the supplier's price list before I can price the starters."),
    ("the contract: please confirm", "I drafted the launch post and scheduled nothing yet. Please confirm the launch date for the spring menu.",
     "Please confirm the launch date for the spring menu."),
    ("the contract: I cannot continue until you choose", "The flour comparison is done: rye and spelt both pass the proofing "
     "test. I cannot continue until you choose a flour for the starter.", "I cannot continue until you choose a flour for the starter."),
    ("waiting for your go-ahead", "The menu page is staged and the backup is taken. I'm waiting for your go-ahead before I "
     "publish it to the live site.", "I'm waiting for your go-ahead before I publish it to the live site."),
    ("could you send me", "The import ran on staging and the counts match. Could you send me the moderator export from "
     "the admin page?", "Could you send me the moderator export from the admin page?"),
    ("a heading that states the need", "The menu draft is done.\n\n## What I need from you\n\n- The supplier's price list\n"
     "- A launch date", "What I need from you"),
    ("let me know which", "Both menus are drafted and priced. Let me know which of the two should go live first, the "
     "winter or the spring one.", "Let me know which of the two should go live first, the winter or the spring one."),
    ("a list item: please, in bold", "The starters are priced.\n\n- **Please grant** the menu bot its publish permission "
     "in the admin console.\n- The rest is done.", "Please grant the menu bot its publish permission in the admin console."),
    ("still need your call", "The merge is through and the launch build passed. I still need your call on the winter "
     "menu: keep it for the holidays, or retire it?", "I still need your call on the winter menu: keep it for the holidays, or retire it?"),
    ("curly apostrophes", "The proofing logs are in. I can\u2019t publish the starter recipe until you pick the flour.",
     "I can\u2019t publish the starter recipe until you pick the flour."),
]
for name, text, sentence in NEED:
    r = H.looks_like_ask(text)
    check(f"need: {name}", r == {"fire": True, "why": "need", "sentence": sentence}, r)

QUESTION = [
    ("a decision in the closing part", "I compared the two flours for the sourdough starter and both pass the proofing "
     "test.\n\nWhich flour should the starter use for the launch menu?", "Which flour should the starter use for the launch menu?"),
    ("a go-ahead before a step that cannot be undone", "The menu page is staged and the old starters table is backed up. "
     "Shall I proceed with deleting the old starters table?", "Shall I proceed with deleting the old starters table?"),
    ("a numbered list of decisions (the list mark is not shown)", "Two decisions remain:\n\n1. Which flour should the starter "
     "use?\n2. Should the launch move to Friday?", "Should the launch move to Friday?"),
    ("a question followed by a recommendation", "The launch date clashes with the bakery's holiday. Do you want the launch "
     "on Friday or on Monday? I'd go with Monday.", "Do you want the launch on Friday or on Monday?"),
]
for name, text, sentence in QUESTION:
    r = H.looks_like_ask(text)
    check(f"question: {name}", r == {"fire": True, "why": "question", "sentence": sentence}, r)

QUIET = [
    ("the contract's offer: want me to also", "I added the recipe tests and all 40 pass. Want me to also add the tests?"),
    ("the contract's offer: would you like a summary", "The launch notes are written and filed. Would you like a summary?"),
    ("the contract's offer: should I also", "The menu page renders on every screen size now. Should I also tidy the menu page?"),
    ("would you prefer that I", "The menu page works on both themes. Would you prefer that I split it into two files?"),
    ("let me know if you have questions", "I renamed the flour fields and reran the suite; everything passes.\n\n"
     "Let me know if you have questions."),
    ("a courtesy: sound good", "The starters are priced and the menu page is live on staging. Sound good?"),
    ("a courtesy: does that look right", "The starters are priced and the menu page is live on staging. Does that look right to you?"),
    ("a courtesy: is there anything else", "The spring menu is published. Is there anything else you want changed on the menu page?"),
    ("no need, said plainly", "The supplier emailed the price list after all. Please don't worry about it: nothing is needed from you."),
    ("a fenced brief for another session", "Here is the brief for the pastry session:\n\n```\nPlease confirm the launch "
     "date before you start.\n```\n\nThat session will start once you paste it."),
    ("an unterminated fence", "Here is the brief for the pastry session, cut short:\n\n```text\nPlease confirm the launch date."),
    ("a block quote", "The head chef wrote:\n\n> Please confirm the launch date by Friday.\n\nI passed it on to the launch channel."),
    ("inline code", "The banner now reads `Please confirm your order` on the checkout page, and the tests pass."),
    ("a quoted sentence", 'The moderator lead left "please confirm the launch date" on the ticket, and the bot answered it.'),
    ("a table row", "| Step | Who |\n|---|---|\n| Please confirm the launch date | you |\n\nThe table lists what the launch team does."),
    ("indented code", "The command for the pastry repo:\n\n    please confirm --date 2026-03-01\n\nIt prints the menu's launch date."),
    ("the closing pointer line", "The spring menu is staged and the starters are priced.\n\nledgr: 1 item for you"),
    ("a rhetorical question answered at once", "I checked the proofing logs for the rye starter. So what does this mean "
     "for the launch? Nothing changes on our side."),
    ("a step for a third party", "The head chef needs to sign off on the spring menu before it ships, and the supplier has "
     "to confirm the flour order."),
    ("a later step", "Once the supplier replies, I'll need you to approve the flour order; until then the draft waits."),
    ("a wait on the agent's own tools", "I need the test results before I go on; the suite is still running on the menu page."),
    ("an offer worded with please", "If you'd like, please send the winter menu too and I'll price it the same way."),
    ("a question early in the reply, status after it", "Which flour should the starter use? I looked into it: rye wins on "
     "every test.\n\nThe menu page is published, the tests pass, and the launch post is scheduled for Friday."),
    ("a short question", "The starters are priced and the menu page is live on staging. Thoughts?"),
    ("a question inside quotes", 'The head chef asked "can we launch on Friday?" and the calendar says yes, so it is booked.'),
    ("a URL with a question mark", "The menu is live at https://staging.recipes.example/menu?season=spring and every link works."),
    ("the empty reply", ""),
    ("a reply under MIN_CHARS", "Please confirm."),
    ("not a string", None),
]
for name, text in QUIET:
    r = H.looks_like_ask(text)
    check(f"quiet: {name}", r == {"fire": False, "why": "", "sentence": ""}, r)

# The closing part is the last CLOSING sentences: a question further up is not the reply's closing question.
early = "Which flour should the starter use for the menu?\n\n" + " ".join(f"Step {i} of the import is done." for i in range(5))
check("question: only the closing part is read", not H.looks_like_ask(early)["fire"], H.looks_like_ask(early))
# The need rule reads the whole reply; the last need is the one returned.
two = "Please confirm the launch date. The menu is staged. I need your sign-off on the price list before Friday."
check("need: anywhere, the last one returned", H.looks_like_ask(two)["sentence"] == "I need your sign-off on the price list before Friday.",
      H.looks_like_ask(two))
# Only the last SCAN_MAX characters are read.
far = "Please confirm the launch date for the spring menu.\n\n" + ("The import of the menu went fine. " * 3000)
check("long: an ask further back than SCAN_MAX is not read", len(far) > H.SCAN_MAX and not H.looks_like_ask(far)["fire"],
      len(far))

# Time: a 20 KB reply in a few milliseconds; adversarial replies stay bounded.
reply20 = ("The import of the spring menu went through, every starter is priced, and the tests pass on staging. " * 200
           + "\n\nI need you to send the supplier's price list before the launch.")
ts = []
for _ in range(15):
    t0 = time.perf_counter()
    r = H.looks_like_ask(reply20)
    ts.append((time.perf_counter() - t0) * 1000)
ts.sort()
print(f"  a {len(reply20) // 1024} KB reply: median {ts[7]:.1f} ms, max {ts[-1]:.1f} ms")
check("time: a 20 KB reply fires, median under 50 ms", r["fire"] and len(reply20) >= 20_000 and ts[7] < 50, (ts[7], r))
for name, text in (("one 60 KB line of words, no punctuation", "please can't i need until you " * 2000),
                   ("60 KB of question marks", "? " * 30000),
                   ("60 KB of backticks and quotes", '`"' * 30000),
                   ("200 KB of one sentence", "the menu " * 22000)):
    t0 = time.perf_counter()
    H.looks_like_ask(text)
    ms = (time.perf_counter() - t0) * 1000
    print(f"  {name}: {ms:.1f} ms")
    check(f"time: {name} under 500 ms", ms < 500, ms)

# -- 3. The pieces -------------------------------------------------------------------------------------------------
import parse_block  # noqa: E402
import ledgr_extract as X  # noqa: E402
import ledgr_config as K  # noqa: E402
import ledgr_core as C  # noqa: E402

check("has_block: the same openings as parse_block (OPEN, OPEN_XML)",
      H.BLOCK_OPEN.pattern == parse_block.OPEN.pattern and H.BLOCK_OPEN_XML.pattern == parse_block.OPEN_XML.pattern,
      (H.BLOCK_OPEN.pattern, parse_block.OPEN.pattern))
for name, text, want in (("a valid block", "Done.\n\n```ledgr-asks\n- needed \u00b7 do \u00b7 Send the price list\n```", True),
                         ("an empty JSON array", "Done.\n\n```ledgr-asks\n[]\n```", True),
                         ("an unterminated block", "Done.\n\n```ledgr-asks\n[{\"text\": \"Send", True),
                         ("the XML form", "Done.\n<ledgr-asks>\n[]\n</ledgr-asks>", True),
                         ("four tildes", "Done.\n~~~~ ledgr-asks\n[]\n~~~~", True),
                         ("the word in prose", "I will write a ledgr-asks block next time.", False),
                         ("another fence", "```python\nprint('ledgr-asks')\n```", False)):
    check(f"has_block: {name}", H.has_block(text) is want, text)
check("MIN_CHARS equals ledgr_extract.MIN_CHARS", H.MIN_CHARS == X.MIN_CHARS, (H.MIN_CHARS, X.MIN_CHARS))

TPL = 'ledgr: "{sentence}" and again {sentence}.'
check("fill: every {sentence} replaced, double quotes made single, squashed",
      H.fill(TPL, 'Please   confirm\nthe "spring" date') == "ledgr: \"Please confirm the 'spring' date\" and again Please confirm the 'spring' date.",
      H.fill(TPL, 'Please   confirm\nthe "spring" date'))
long_s = "Please confirm " + "the launch date " * 20
cut = H.fill("{sentence}", long_s)
check("fill: cut at 160 characters, an ellipsis last", H.SENTENCE_MAX == 160 and 150 < len(cut) <= 160 and cut.endswith("\u2026"),
      (len(cut), cut))
check("fill: curly double quotes made single", H.fill("{sentence}", "\u201cyes\u201d") == "'yes'", H.fill("{sentence}", "\u201cyes\u201d"))
check("fill: a text without {sentence} is used as it is", H.fill("Declare what you need.", "x") == "Declare what you need.")

shipped = open(os.path.join(BIN, "lib", "asks-handback.txt"), encoding="utf-8").read().strip()
check("the shipped text holds {sentence} once and the reply's closing words", shipped.count("{sentence}") == 1
      and shipped.endswith("ledgr: nothing to declare"), shipped)
check("turn_end: block-first, always-model, a missing or unknown value read the model",
      [K.turn_end(c) for c in ({"extract": {"mode": "block-first"}}, {"extract": {"mode": "always-model"}}, {"extract": {}},
                               {}, None, {"extract": {"mode": "Agent"}}, {"extract": {"mode": " agent"}}, {"extract": "agent"})]
      == ["model"] * 8)
check("turn_end: exactly agent, exactly block-only", K.turn_end({"extract": {"mode": "agent"}}) == "agent"
      and K.turn_end({"extract": {"mode": "block-only"}}) == "none")
check("handback_text: missing, empty, blank or not a string: the shipped text",
      all(K.handback_text(c) == shipped for c in ({}, {"extract": {}}, {"extract": {"handbackText": ""}},
                                                   {"extract": {"handbackText": "  \n "}}, {"extract": {"handbackText": 5}})))
check("handback_text: the person's words, trimmed", K.handback_text({"extract": {"handbackText": "  Declare {sentence} now.\n"}})
      == "Declare {sentence} now.")
check("handback_text: cut at HANDBACK_MAX (1,200)", K.HANDBACK_MAX == 1200
      and len(K.handback_text({"extract": {"handbackText": "x" * 5000}})) == 1200)
check("handback_text: not among the defaults written", "handbackText" not in K.DEFAULT_CONFIG["extract"])

import claude_hook  # noqa: E402
out = json.loads(claude_hook.handback_out("text one"))
check("handback_out: additionalContext, as the contract says (Claude Code 2.1.163 or newer)",
      out == {"hookSpecificOutput": {"hookEventName": "Stop", "additionalContext": "text one"}}, out)
check("handback_out: the block form when chosen", json.loads(claude_hook.handback_out("t", "block")) == {"decision": "block", "reason": "t"})
check("handback_out: the form shipped is additionalContext", claude_hook.HANDBACK_FORM == "context" and claude_hook.STOP_CONTEXT_SINCE == "2.1.163")

# extract() in each mode: agent never calls the model, not for a reply without a block, nor for the audit beside one.
import providers  # noqa: E402
calls = []


def fake_call(*a, **k):
    calls.append(1)
    return {"ok": True, "data": {"asks": []}, "text": "{\"asks\": []}", "usage": None, "model": "fake", "request_id": None,
            "error": None, "provider": "fake"}


providers.call = fake_call
reply = "The spring menu is staged. Please confirm the launch date for the spring menu before Friday."
block = reply + "\n\n```ledgr-asks\n- needed \u00b7 confirm \u00b7 Confirm the launch date \u00b7 summary: Say yes or name a date.\n```"
sid = "hb-extract-session"
for mode, msg, audit, want_src, want_gate, want_calls in (
        ("agent", reply, 0, "skip", "agent", 0),
        ("agent", block, 1, "block", None, 0),                    # the audit never runs in agent mode
        ("agent", "Please confirm.", 0, "skip", None, 0),         # under MIN_CHARS, as before
        ("block-only", reply, 0, "skip", None, 0),
        ("block-first", reply, 0, "model", None, 1),
        ("always-model", reply, 0, "model", None, 1),
        ("block-first", block, 1, "block", None, 1)):             # the audit, as before
    calls.clear()
    cfg = K.defaults()
    cfg["extract"].update(mode=mode, audit_rate=audit)
    res = X.extract(msg, cfg, {"turn": 3}, sid, turn=3)
    check(f"extract: mode {mode}{', audit 1' if audit else ''}, {'a block' if msg is block else 'short' if len(msg) < 40 else 'no block'}: "
          f"source {want_src}, gate {want_gate}, {want_calls} model call(s)",
          res["source"] == want_src and res.get("gate") == want_gate and len(calls) == want_calls, (res, len(calls)))
# A turn file (a ledgr tool call this turn) settles as before in agent mode.
os.makedirs(C.path("mcp", X.safe_name(sid)), exist_ok=True)
C.write_json(C.path("mcp", X.safe_name(sid), "4.json"), {"v": 2, "session_id": sid, "turn": 4, "asks": [], "calls": 1})
cfg = K.defaults()
cfg["extract"]["mode"] = "agent"
calls.clear()
res = X.extract(reply, cfg, {"turn": 4}, sid, turn=4)
check("extract: agent mode with a turn file: source tool, gate tool, no model call",
      res["source"] == "tool" and res.get("gate") == "tool" and not calls, res)

check("no bytecode in the mod folder", not [p for p in glob.glob(os.path.join(BIN, "**", "*"), recursive=True)
                                            if p.endswith(".pyc") or os.path.basename(p) == "__pycache__"])
shutil.rmtree(SCRATCH, ignore_errors=True)
print(f"\n{'OK' if not fails else 'FAILED'}: hand-back, {checks} checks, {fails} failure(s)")
sys.exit(1 if fails else 0)
