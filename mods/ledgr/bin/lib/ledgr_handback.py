"""ledgr's hand-back text test (docs/design/Asks.md 19.3): does a reply that declared nothing read like a request
to the user? Pure: no I/O, no ledgr import, the standard library only. Agent-neutral; the Claude Code adapter's Stop
hook (adapters/claude/claude_hook.py `handback`) calls it only with config extract.mode "agent".

looks_like_ask(text) -> {"fire": bool, "why": "need" | "question" | "", "sentence": str}
  Before testing, the text loses (`clean`): fenced blocks (``` or ~~~, closed or running to the end), indented code
  (a run of lines indented four spaces or a tab after a blank line, not a list's), block-quote lines, table rows,
  the closing pointer line (trailing lines that begin "ledgr:"), and within a line inline code, double-quoted spans
  and links' URLs (masked to the same length, so the sentence shown is the reply's own words). Then two rules, on
  each sentence's lower-cased masked form (`units`, `sentences`):
  - need: anywhere, a sentence that states a need of the user (NEED: "I need you to send", "I still need your
    call", "a few things need you", "please confirm", "I cannot continue until you choose", "waiting for your
    go-ahead", "could you send", "send me that output", "let me know which", "what I'll change, once you
    confirm", "if you're able to share"), unless it says no need (NO_NEED) or reads as an offer or a later step
    (NOT_NOW). The last such sentence is the one returned.
  - question: in the closing part (the last CLOSING sentences), a sentence ending in "?", of at least QUESTION_WORDS
    words, the last of its paragraph or list item (or followed there only by a recommendation), that is not an
    offer or a courtesy (OFFER_Q, OFFER_ANY: "Want me to also add the tests?", "Would you like a summary?",
    "Should I also tidy the menu page?", "Sound good?", "Anything else?") and not rhetorical (RHETORIC).
  It errs to silence: a miss costs one undeclared ask the person still reads in the reply; a false fire costs the
  main model's tokens and a later turn end. Text under MIN_CHARS never fires. Only the last SCAN_MAX characters are
  read. No pattern can backtrack without bound: every gap is bounded and the patterns run per sentence.
has_block(text): a ledgr-asks block opens anywhere in the text (parse_block's two openings, closed or not): the
  agent addressed ledgr, so the Stop is never handed back (19.2, 5).
fill(template, sentence): the hand-back text with {sentence} replaced wherever it stands (19.4): the sentence
  squashed, its double quotes made single, cut at SENTENCE_MAX characters.
"""
import re

MIN_CHARS = 40              # ledgr_extract.MIN_CHARS (a reply shorter than this asks nothing; test_handback holds them equal)
SCAN_MAX = 60000            # the last characters read (extract.max_chars' default: the model reads no more either)
SENTENCE_MAX = 160          # the sentence in the hand-back text (Asks.md 19.4)
CLOSING = 3                 # the closing part: this many last sentences of what is left
QUESTION_WORDS = 3          # a question shorter than this ("Thoughts?", "Ready to go?") is a courtesy or a heading

# parse_block's openings (OPEN, OPEN_XML); test_handback holds them equal to parse_block's.
BLOCK_OPEN = re.compile(r"^ {0,3}(`{3,}|~{3,})[ \t]*" + re.escape("ledgr-asks") + r"[ \t]*$", re.M)
BLOCK_OPEN_XML = re.compile(r"^ {0,3}<" + re.escape("ledgr-asks") + r">[ \t]*$", re.M)

FENCE_OPEN = re.compile(r"^ {0,3}(`{3,}|~{3,})")          # ledgr_extract.FENCE_OPEN
QUOTE_LINE = re.compile(r"^ {0,3}>")                       # ledgr_extract.QUOTE_LINE
TABLE_LINE = re.compile(r"^\s*\|")
POINTER_LINE = re.compile(r"^[\s*_`>]*ledgr\s*:", re.I)
INDENTED = re.compile(r"^(?: {4}|\t)")
LIST_ITEM = re.compile(r"^\s*(?:[-*+\u2022]|\d{1,3}[.)])\s+")
HEADING = re.compile(r"^\s{0,3}#{1,6}\s")
INLINE_CODE = re.compile(r"(`+)(?:(?!\1).){1,400}?\1")
QUOTED = re.compile(r'"[^"\n]{1,300}?"|\u201c[^\u201c\u201d\n]{1,300}?\u201d')
LINK_URL = re.compile(r"\]\([^)\s]{1,500}\)|<https?://[^>\s]{1,500}>|https?://[^\s)>\]]{1,500}")
# A sentence ends after . ! ? (and any closing marks), before whitespace.
SENT_END = re.compile(r"[.!?]+[)\"'\u2019\u201d*_\]]*(?=\s)")
LEAD = re.compile(r"[\s>*_#\-+\u2022]*(?:\d{1,3}[.)]\s+)?[\s*_]*")   # matched at a sentence's start
TRAIL = re.compile(r"[\s*_)\]\"'\u2019\u201d]+$")
WORD = re.compile(r"[a-z0-9][a-z0-9'-]*")

NEED = (
    # "I need you to send", "I still need your call", "I need the price list from you", "what I need from you"
    re.compile(r"\b(?:i|we)(?: still| really| also| first| just| now| only)? need (?:you\b|your\b|(?:[a-z0-9'-]+ ){0,6}?from you\b)"),
    # "a few things need you", "one thing needs you", "this needs your sign-off"
    re.compile(r"\b(?:thing|things|item|items|step|steps|this|that|these|those|it|which) needs? (?:you\b|your (?:input|answer|"
               r"call|decision|sign-?off|approval|go-?ahead|review|ok|okay|confirmation|choice|pick|word|eyes|help)\b)"),
    # "please confirm the launch date", "so please kick it off", "before this ships, please open"
    re.compile(r"(?:^|[,;:(\u2014\u2013] |\b(?:and|so|then|but|now|first|also|meanwhile|next) )please (?!let me know\b|feel free\b|"
               r"note\b|ignore\b|disregard\b|see\b|refer\b|keep in mind\b|bear in mind\b|be aware\b|do not hesitate\b|"
               r"don't hesitate\b|excuse\b|forgive\b|enjoy\b)[a-z]"),
    # "I cannot continue until you choose a flour", "I can't publish the menu without your sign-off"
    re.compile(r"\b(?:i|we) (?:can't|cannot|can not|couldn't|won't be able to|am unable to|are unable to)\b[^.?!]{0,80}?"
               r"\b(?:until|unless|without|before) (?:you|your)\b"),
    re.compile(r"\b(?:i'm|i am|we're|we are) (?:unable to|not able to)\b[^.?!]{0,80}?\b(?:until|unless|without|before) (?:you|your)\b"),
    # "I'm blocked on your answer", "I'm waiting for your go-ahead"
    re.compile(r"\b(?:i'm|i am|we're|we are) (?:still )?(?:blocked|stuck|waiting)(?: on| for| until| by)? (?:you|your)\b"),
    re.compile(r"\bblocked (?:on|by|until) (?:you|your)\b"),
    # "could you send me the price list?", "can you confirm the date?"
    re.compile(r"\b(?:can|could|would|will) you(?: please)?(?: also)? (?:send|share|provide|confirm|check|run|approve|grant|give|"
               r"tell|pick|choose|decide|review|look at|look over|add|create|sign|paste|forward|upload|test|try|verify|restart|"
               r"install|open|post|reply|answer|enable|invite|merge|deploy|let me know (?:which|whether))\b"),
    # "send me that output", "tell me which flour", at the start of a sentence (CORE)
    re.compile(r"^(?:and |then |also |now |so )?(?:send|give|paste|forward|share) me\b"),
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
# An offer, a condition the agent hands back, or a later step: never a need now.
NOT_NOW = re.compile(r"\bif you(?:'d| would)? (?:like|want|prefer|wish)\b|\b(?:want|like) me to\b|\bi can also\b|"
                     r"\b(?:i'll|i will|you'll|you will|we'll|we will) need\b|\bat some point\b|\beventually\b|"
                     r"\bin the future\b|\bnext time\b|\blater on\b")

# A question that offers, checks in, or is a courtesy (on CORE, the sentence without its list mark and markup).
OFFER_Q = re.compile(
    r"^(?:(?:so|and|also|or|then|ok|okay|alright),? )?(?:do you want me\b|want me\b|would you like\b|would you prefer (?:that )?i\b|"
    r"should i\b|shall i\b|shall we\b|should we\b|can i\b|could i\b|may i\b|is it (?:ok|okay|alright|fine) (?:if|for me)\b|"
    r"how about\b|what about\b|want (?:a|an|the|it|that|this|those|these|more|me|us|to)\b|need (?:anything|me|a|an|the|more)\b|"
    r"anything else\b|any (?:other |more |further )?(?:questions|objections|thoughts|concerns|issues|feedback)\b|"
    r"(?:does|did|do) (?:this|that|it|everything|these|those) (?:make sense|work|help|look|sound|seem|match|answer|cover|fit|read)\b|"
    r"(?:sound|sounds|look|looks|seem|seems) (?:good|right|ok|okay|reasonable|fine)\b|makes? sense\b|"
    r"ready\b|thoughts\b|questions\b|is there anything\b|is (?:that|this) (?:ok|okay|alright|fine|what you)\b|happy with\b|"
    r"good to go\b|all good\b|any luck\b)")
# A request for a go-ahead before a step ("Shall I proceed with the migration?", "OK to go ahead?") is an ask, not an
# offer, unless it offers more ("also", "too").
GO_AHEAD = re.compile(r"^(?:(?:so|and|then),? )?(?:(?:should|shall|can|may) i|(?:is it )?(?:ok|okay|fine|alright) (?:for me )?to) "
                      r"(?:go ahead|proceed)\b(?!.{0,80}\b(?:also|too|as well)\b)")
OFFER_ANY = re.compile(r"\b(?:want|like) me to\b|\bif you(?:'d| would)? like\b|\bif you want\b|\bshould i also\b|\bi can also\b|"
                       r"\bwant me to\b|\bshall i\b")
RHETORIC = re.compile(r"^(?:why\b|how come\b|what if\b|what's next\b|what is next\b|what now\b|what changed\b|what's left\b|"
                      r"what is left\b|the (?:result|catch|fix|cause|upshot)\b)")
# After a question, in the same paragraph: a recommendation keeps it the closing question.
RECOMMEND = re.compile(r"^(?:i(?:'d| would)? (?:recommend|suggest|lean|go with|prefer|pick|vote)|my (?:recommendation|suggestion|"
                       r"pick|vote|preference|default)|(?:either|both) (?:works|is fine|are fine|would work)|i recommend)\b")


def _mask(line):
    """`line` with inline code, double-quoted spans and links' URLs replaced by spaces, the same length."""
    out = list(line)
    for rx in (INLINE_CODE, QUOTED, LINK_URL):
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
    a following plain line continuing it."""
    out, cur = [], None
    for line, masked in pairs:
        if not line.strip():
            cur = None
            continue
        a, b = len(line) - len(line.lstrip()), len(line.rstrip())   # the same cut on both: they stay aligned
        line, masked = line[a:b], masked[a:b]
        head = bool(HEADING.match(line))
        if cur is None or head or LIST_ITEM.match(line) or cur[2]:
            cur = [line, masked, head]
            out.append(cur)
        else:
            cur[0] += " " + line
            cur[1] += " " + masked
    return [tuple(u) for u in out]


def sentences(unit_list):
    """[(sentence, masked, unit index, last in its unit, heading, (its unit's [(sentence, masked)], its index))], in
    order. A sentence is shown without its list mark, leading markup or bold marks."""
    out = []
    for ui, (text, masked, head) in enumerate(unit_list):
        cuts, start = [], LEAD.match(masked).end()         # past the unit's list mark ("1. " is not a sentence)
        for m in SENT_END.finditer(masked, start):
            cuts.append((start, m.end()))
            start = m.end()
        if start < len(masked):
            cuts.append((start, len(masked)))
        parts = []
        for a, b in cuts:
            a += LEAD.match(masked, a).end() - a           # without its list mark and leading markup
            if masked[a:b].strip():
                parts.append((text[a:b].replace("**", "").replace("__", "").strip(), masked[a:b].strip()))
        for i, (t, mk) in enumerate(parts):
            out.append((t, mk, ui, i == len(parts) - 1, head, (parts, i)))
    return out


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


def asks_question(masked, last_in_unit, after=()):
    """True when the masked sentence is a question put to the user (19.3's question rule): it ends in "?", has at
    least QUESTION_WORDS words, is not an offer, a courtesy or rhetorical (a request for a go-ahead is not an offer:
    GO_AHEAD), and is the last sentence of its paragraph or list item, or is followed there only by a
    recommendation."""
    s = " ".join(masked.lower().split())
    if not TRAIL.sub("", s).endswith("?"):
        return False
    core = _core(s)
    if len(WORD.findall(core)) < QUESTION_WORDS:
        return False
    if RHETORIC.search(core) or NO_NEED.search(core):
        return False
    if not GO_AHEAD.search(core) and (OFFER_Q.search(core) or OFFER_ANY.search(core)):
        return False
    if not last_in_unit and not all(RECOMMEND.search(_core(mk)) for _, mk in after):
        return False
    return True


def looks_like_ask(text):
    """{"fire", "why", "sentence"}: see the module's doc."""
    quiet = {"fire": False, "why": "", "sentence": ""}
    if not isinstance(text, str) or len(text.strip()) < MIN_CHARS:
        return quiet
    if len(text) > SCAN_MAX:
        cut = text[-SCAN_MAX:]
        nl = cut.find("\n")
        text = cut[nl + 1:] if 0 <= nl < 2000 else cut
    sents = sentences(units(clean(text)))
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
