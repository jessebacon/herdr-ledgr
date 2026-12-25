"""ledgr config: defaults for ledgr-data/config.json (spec Appendix B plus the provider seam) and
the loader. A missing file is created with the defaults; an invalid one is left alone and the
defaults are used."""
import json
import os

import ledgr_core as C

DEFAULT_CONFIG = {
    "v": 1,
    "instruct_block": True,           # the master switch: print the ledgr-asks instruction at
                                      # SessionStart (startup, resume, clear, compact); false is
                                      # asks.handoff "prose" whatever that says
    "instruct_reinject": True,        # the note (docs/design/Asks.md 6), not in prose: after a turn
                                      # whose model call found asks (kept unconfirmed), and at a
                                      # session's first real prompt, name them once at its next
                                      # prompt (lib/asks-note-unconfirmed.txt); the whole instruction
                                      # is no longer printed again there
    "asks": {
        "handoff": "ledgr",             # who owns the closing list the agent gives you (handoff()):
                                        # ledgr = blocking and needed items only in the ledgr-asks block,
                                        # the prose ends with one pointer line "ledgr: N items for you,
                                        # M blocking" and lists nothing; both = the prose list as usual
                                        # plus the block; prose = no instruction at all, extractor only.
                                        # Read at every hook run: a running session gets the new wording
                                        # at its next prompt
    },
    "extract": {
        "mode": "block-first",          # block-first | always-model | block-only | agent (turn_end())
        "provider": "anthropic",        # anthropic | openai-compatible | cli
        "model": "claude-haiku-5-5",    # model id for the chosen provider
        "base_url": None,               # openai-compatible only, e.g. http://localhost:11434/v1
        "audit_rate": 0,
        "cli_fallback": False,          # no anthropic key -> use the cli provider
        "max_chars": 60000,
        "timeout_s": 20,
        "threshold": "needed",          # the mod's: asks at or above this level (optional < needed <
                                        # blocking) are open rows and count on the chip; lower ones
                                        # are kept as suggestions. Read again when the file changes
        # "belowThreshold" (docs/design/Asks.md 13): "fold" (missing reads so) or "drop"; below_threshold().
        # Not among the defaults written: a missing key is fold, so a new file behaves as an old one, and a
        # default written into every new file would stay there if the default ever changed (retention_days).
    },
    "surface": {"openPanelOnAsks": False},
    "branch": {"maxDepth": 2},
    "ui": {"foldAsksWhileWorking": False,     # the panel's: True = the asks lane folds while the agent works
           "animations": True,                # the panel's and chip's: False = no motion at all
           "pasteIntoPrompt": True,           # the panel's: True = Paste answer(s) / Paste into trunk paste
                                              # the message into the target's prompt (terminal.paste, once
                                              # its pane has the focus; never Enter); False = clipboard + focus
           "textScale": 1},                   # the mod's: every text size it draws times this, 0.8 to 1.6 in
                                              # steps of 0.05 (config.js textScaleOf); the settings dialog writes it
    "spaces": {"disabled": []},       # Herdr space ids where ledgr is off: no instruction and no
                                      # extraction for a session there (the hooks), no chip, no capture,
                                      # the panel says so; items are kept. The panel's session menu
                                      # writes it. A list: a config.json value replaces it whole
    "links": {"editor": "open"},      # the mod's: what a file path clicked in the detail dialog opens
                                      # with: open (the default app; a script opens as text, never run),
                                      # zed, code (at its line), or a command of your own with {path},
                                      # {line}, {col}, never a shell or a terminal (links.js openerArgv)
    "retention_days": 3,              # the mod's (writer.js housekeeping): closed items stay in the list
                                      # this many days, then move to ledgr-data/archive/<sid>/ (still read
                                      # and reopened from the panel's Closed fold); a dismissed one never
                                      # before 7 days. The settings dialog writes it (1 to 30). Was 14
    "retention": {"turns": 12,        # the mod's: turn records store.json keeps per session, the newest;
                                      # older ones go to an archive file (config.js, store.js planSlim)
                  "coldDays": 7},     # days a session nobody touched stays in store.json; 0 = always (and the writer brings every moved session back)
}


HANDOFF_MODES = ("ledgr", "both", "prose")


def handoff(cfg):
    """The effective asks.handoff: "prose" when instruct_block (the master switch) is not true;
    else asks.handoff, "ledgr" when missing or unknown."""
    if not isinstance(cfg, dict) or cfg.get("instruct_block") is not True:
        return "prose"
    m = (cfg.get("asks") or {}).get("handoff") if isinstance(cfg.get("asks"), dict) else None
    m = m.strip().lower() if isinstance(m, str) else ""
    return m if m in HANDOFF_MODES else "ledgr"


def list_back(cfg):
    """asks.listBack (docs/design/Asks.md 18.6): whether the agent is shown its own earlier open asks, in the
    declare_asks and resolve_asks results (still_open), in a note at a prompt at most once in five turns
    (lib/asks-note-open.txt) and at a SessionStart after a compact or a resume. On unless it is exactly false. Not
    among the defaults written into a new config.json; no settings row."""
    a = cfg.get("asks") if isinstance(cfg, dict) and isinstance(cfg.get("asks"), dict) else {}
    return a.get("listBack") is not False


def attention(cfg):
    """asks.attention (docs/design/Asks.md 20.6): whether a blocking ask raises Herdr's own attention signal at a Stop
    (the terminal shown as an agent that needs the person: lib/herdr_attention.py). On unless it is exactly false. Not
    among the defaults written into a new config.json; no settings row."""
    a = cfg.get("asks") if isinstance(cfg, dict) and isinstance(cfg.get("asks"), dict) else {}
    return a.get("attention") is not False


LEVELS = ("optional", "needed", "blocking")     # lowest to highest (ledgr_asks.LEVELS, store.js LEVELS)
BELOW_MODES = ("fold", "drop")


def threshold(cfg):
    """extract.threshold, as store.js thresholdOf reads it: optional, needed or blocking, trimmed and in any case;
    anything else is needed."""
    ex = cfg.get("extract") if isinstance(cfg, dict) and isinstance(cfg.get("extract"), dict) else {}
    v = ex.get("threshold")
    v = str(v).strip().lower() if v is not None else ""
    return v if v in LEVELS else "needed"


def below_threshold(cfg):
    """extract.belowThreshold (docs/design/Asks.md 13): what becomes of an ask below the threshold that nobody
    recorded yet. "fold" (the default: recorded, shown folded as a suggestion) or "drop" (not recorded, by the
    MCP server, a block at Stop or the extractor). Exactly "drop" is drop (config.js belowThresholdOf); anything
    else, a missing key included, reads as fold."""
    ex = cfg.get("extract") if isinstance(cfg, dict) and isinstance(cfg.get("extract"), dict) else {}
    return "drop" if ex.get("belowThreshold") == "drop" else "fold"


def below(level, th):
    """True when `level` is below the threshold `th` (an unknown threshold reads as needed, an unknown level as
    needed)."""
    th = th if th in LEVELS else "needed"
    level = level if level in LEVELS else "needed"
    return LEVELS.index(level) < LEVELS.index(th)


def blocking_only(cfg):
    """The user keeps only what blocks the agent (Asks.md 13): belowThreshold "drop" with the threshold blocking.
    The hooks then tell the session (lib/asks-instruction-blocking-only.txt)."""
    return below_threshold(cfg) == "drop" and threshold(cfg) == "blocking"


# The hand-back (docs/design/Asks.md 19). extract.handbackText, the person's words for what the agent is told, is
# not among the defaults written; a missing key is the shipped text, lib/asks-handback.txt.
HANDBACK_MAX = 1200
HANDBACK_FILE = "asks-handback.txt"


def turn_end(cfg):
    """Who checks a reply that declared nothing (Asks.md 19.1), from extract.mode as ledgr_extract.extract() reads it:
    "agent" for exactly "agent" (the Stop hook hands the turn back to the agent when the reply reads like a request;
    no model call), "none" for exactly "block-only" (nothing is read), else "model" (block-first, always-model, a
    missing or unknown value: the small model). config.js turnEndOf is its mirror."""
    ex = cfg.get("extract") if isinstance(cfg, dict) and isinstance(cfg.get("extract"), dict) else {}
    m = ex.get("mode")
    return "agent" if m == "agent" else "none" if m == "block-only" else "model"


def handback_text(cfg):
    """What the agent is told at a hand-back (Asks.md 19.4), before {sentence} is filled: extract.handbackText trimmed
    and cut at HANDBACK_MAX characters when it is a string with any text, else the shipped lib/asks-handback.txt
    (trimmed; "" when that cannot be read)."""
    ex = cfg.get("extract") if isinstance(cfg, dict) and isinstance(cfg.get("extract"), dict) else {}
    v = ex.get("handbackText")
    if isinstance(v, str) and v.strip():
        return v.strip()[:HANDBACK_MAX]
    return (C.read_text(os.path.join(C.LIB, HANDBACK_FILE)) or "").strip()


# Away (docs/design/Asks.md 21.1): whether the user is away from the desktop, so a blocking ask goes through the agent's
# own question prompt. One file for every session, ledgr-data/away.json, {"away": true, "at": <ms>, "session": "<sid>"},
# written whole and atomically by the prompt hook alone (set_away, on "/ledgr away" or "/ledgr here"). Not a config.json
# key, so it never races the settings dialog's one writer of config.json (reader.js editConfig).
AWAY_FILE = "away.json"


def away():
    """The away switch as ledgr-data/away.json holds it (Asks.md 21.1): {"away", "at", "session"}. `away` is True only
    when the file is a JSON object whose `away` is exactly true; a missing or unreadable file, one that is not an
    object, or any other value reads as here (False). `at` (ms, a positive whole number) and `session` (a string) as
    the file holds them, else None. One small read; never raises."""
    d = C.read_json(C.path(AWAY_FILE))
    if not isinstance(d, dict):
        return {"away": False, "at": None, "session": None}
    at = d.get("at")
    at = at if isinstance(at, int) and not isinstance(at, bool) and at > 0 else None
    s = d.get("session")
    return {"away": d.get("away") is True, "at": at, "session": s if isinstance(s, str) and s else None}


def set_away(on, session=None):
    """Writes ledgr-data/away.json whole and atomically (a temp file renamed over it): {"away": on, "at": now in ms,
    "session": the session the command was typed in}. Returns what it wrote. Raises what the write raises."""
    d = {"away": on is True, "at": C.now_ms(), "session": session if isinstance(session, str) and session else None}
    C.write_json(C.path(AWAY_FILE), d)
    return d


def defaults():
    return json.loads(json.dumps(DEFAULT_CONFIG))


def deep_merge(base, over):
    out = dict(base)
    for k, v in over.items():
        out[k] = deep_merge(base[k], v) if isinstance(v, dict) and isinstance(base.get(k), dict) else v
    return out


def load(create=True):
    p = C.path("config.json")
    if not os.path.exists(p):
        if create:
            try:
                C.write_json(p, DEFAULT_CONFIG, indent=2)
            except Exception as ex:
                C.log(f"config create failed: {ex}")
        return defaults()
    user = C.read_json(p)
    if not isinstance(user, dict):
        C.log("config.json invalid; using defaults")
        return defaults()
    return deep_merge(defaults(), user)
