#!/usr/bin/env python3
"""Extraction fixtures (spec 9.4): mods/ledgr/fixtures/extract/<name>.md with expectations in
<name>.json ("offline" and "live" sections). Level checks (severity, 2026-11-05): "levels" (exact
count per level), "level_min" (at least), "levels_only" (no other level), "level_by_text" ({"a|b":
level}: an ask whose text or quote contains a or b, case-insensitive, has that level), "rejected_min",
"dropped_min" (at least that many of the model's asks dropped as recorded, optional or fenced:
ledgr_extract.drop_recorded, docs/design/Asks.md 4.2);
"quote_max" (no quote longer than that many characters); "none_matching" (no ask whose text or quote
contains any of these, case-insensitive). The summary (2026-11-23): "summary_all" (every ask has a
non-empty summary), "summary_max" (none longer than that many characters), "summary_names"
({"a|b": ["c|d", "e"]}: the asks whose text or quote contains a or b include one whose summary
contains, for each entry, one of its alternatives, case-insensitive). Runs
adapters/claude/extract.sh --dry-run per fixture with a throwaway LEDGR_DATA (default config).

  python3 -I -B tests/run-extract-fixtures.py                 offline: the real key is never read
                                                              (missing Keychain service), so model
                                                              paths must end in "no credential"
  python3 -I -B tests/run-extract-fixtures.py --live NAME...  live: real Keychain key, real calls;
                                                              prints latency, usage and cost

The regression corpus's live layer (docs/design/Asks.md 10.2; on demand only, never in run-all.sh):
  python3 -I -B tests/run-extract-fixtures.py --live --corpus [CASE...]
for each case in mods/ledgr/fixtures/corpus/ with a "live" section, the text of the reply step live.reply names (an
index into its steps) goes through extract.sh --dry-run, with a snapshot.json built from given.items and the items
the declare steps before it declared (their handles from the step's expect.handles, else the next free ones; one
with repeat_of revises the row it names), under the session id tests/test_corpus.mjs gives the case, and is checked
with the keys above plus "count_max" (at most that many asks). Without --live, --corpus checks the plumbing alone:
each such reply reaches the model path and ends in "no credential" (the real key is never read).
"""
import glob
import hashlib
import json
import os
import subprocess
import sys
import tempfile
import time

HERE = os.path.dirname(os.path.abspath(__file__))
BIN = os.path.dirname(HERE)
FX = os.path.join(os.path.dirname(BIN), "fixtures", "extract")
CORPUS = os.path.join(os.path.dirname(BIN), "fixtures", "corpus")
EXTRACT = os.path.join(BIN, "adapters", "claude", "extract.sh")


def long_fixture(dirpath):
    para = ("I went through the remaining modules, moved the shared helpers into lib, renamed the "
            "config keys, updated the call sites, and reran the suite after each step; every run "
            "passed and nothing else needed to change in this area. ")
    body = (para * (80_000 // len(para) + 1))[:79_800]
    tail = ("\n\nOne thing needs you: confirm whether I should delete the 12 stale feature branches "
            "listed above, or keep them until the release closes.")
    p = os.path.join(dirpath, "long.md")
    with open(p, "w", encoding="utf-8") as f:
        f.write(body + tail)
    return p


def check(res, exp):
    errs = []
    asks = res.get("asks") or []
    if "source" in exp and res.get("source") != exp["source"]:
        errs.append(f"source {res.get('source')!r} != {exp['source']!r} (error {res.get('error')!r})")
    if "error" in exp and res.get("error") != exp["error"]:
        errs.append(f"error {res.get('error')!r} != {exp['error']!r}")
    if "count" in exp and len(asks) != exp["count"]:
        errs.append(f"count {len(asks)} != {exp['count']}: {[a['text'] for a in asks]}")
    if "count_min" in exp and len(asks) < exp["count_min"]:
        errs.append(f"count {len(asks)} < {exp['count_min']}")
    if "count_max" in exp and len(asks) > exp["count_max"]:
        errs.append(f"count {len(asks)} > {exp['count_max']}: {[a['text'] for a in asks]}")
    if exp.get("block_error") and not res.get("block_error"):
        errs.append("block_error missing")
    if exp.get("truncated") and not res.get("truncated"):
        errs.append("truncated flag missing")
    if exp.get("no_model_call") and res.get("provider"):
        errs.append(f"a model was called ({res.get('provider')})")
    decides = [a for a in asks if a["kind"] == "decide"]
    if exp.get("decide_has_options") and not any(len(a["options"]) >= 2 for a in decides):
        errs.append("no decide ask with options")
    if exp.get("decide_has_recommended") and not any(a["recommended"] for a in decides):
        errs.append("no decide ask with recommended")
    for k in exp.get("kinds_include", []):
        if not any(a["kind"] == k for a in asks):
            errs.append(f"no {k} ask")
    if "quotes_present_min" in exp and sum(1 for a in asks if a.get("quote")) < exp["quotes_present_min"]:
        errs.append(f"only {sum(1 for a in asks if a.get('quote'))} quotes verified")
    if "repeat_of" in exp and sorted(a.get("repeat_of") for a in asks if a.get("repeat_of")) != sorted(exp["repeat_of"]):
        errs.append(f"repeat_of {[a.get('repeat_of') for a in asks]} != {exp['repeat_of']}")
    by_level = {}
    for a in asks:
        by_level[a.get("level")] = by_level.get(a.get("level"), 0) + 1
    if "levels" in exp and any(by_level.get(k, 0) != v for k, v in exp["levels"].items()):
        errs.append(f"levels {by_level} != {exp['levels']}")
    for k, v in (exp.get("level_min") or {}).items():
        if by_level.get(k, 0) < v:
            errs.append(f"{by_level.get(k, 0)} {k} < {v} ({by_level})")
    if "levels_only" in exp and any(k not in exp["levels_only"] for k in by_level):
        errs.append(f"levels {by_level} outside {exp['levels_only']}")
    for pat, want in (exp.get("level_by_text") or {}).items():
        alts = [x.lower() for x in pat.split("|")]
        hits = [a for a in asks if any(x in (a.get("text") or "").lower() or x in (a.get("quote") or "").lower() for x in alts)]
        if not hits:
            errs.append(f"no ask matching {pat!r}")
        elif not any(a.get("level") == want for a in hits):
            errs.append(f"{pat!r}: {[(a['text'], a.get('level')) for a in hits]} not {want}")
    for pat in exp.get("none_matching") or []:
        hits = [a["text"] for a in asks if pat.lower() in (a.get("text") or "").lower() or pat.lower() in (a.get("quote") or "").lower()]
        if hits:
            errs.append(f"an ask matches {pat!r}: {hits}")
    if "quote_max" in exp and any(len(a.get("quote") or "") > exp["quote_max"] for a in asks):
        errs.append(f"a quote over {exp['quote_max']} characters: {[len(a.get('quote') or '') for a in asks]}")
    if exp.get("summary_all") and not all(isinstance(a.get("summary"), str) and a["summary"].strip() for a in asks):
        errs.append(f"an ask without a summary: {[a['text'] for a in asks if not a.get('summary')]}")
    if "summary_max" in exp and any(len(a.get("summary") or "") > exp["summary_max"] for a in asks):
        errs.append(f"a summary over {exp['summary_max']} characters: {[len(a.get('summary') or '') for a in asks]}")
    for pat, needs in (exp.get("summary_names") or {}).items():
        alts = [x.lower() for x in pat.split("|")]
        hits = [a for a in asks if any(x in (a.get("text") or "").lower() or x in (a.get("quote") or "").lower() for x in alts)]
        lacks = [[n for n in needs if not any(x.lower() in (a.get("summary") or "").lower() for x in n.split("|"))] for a in hits]
        if not hits:
            errs.append(f"no ask matching {pat!r}")
        elif all(lacks):
            errs.append(f"{pat!r}: no summary names {min(lacks, key=len)}")
    if "rejected_min" in exp and len(res.get("rejected") or []) < exp["rejected_min"]:
        errs.append(f"rejected {res.get('rejected')} has fewer than {exp['rejected_min']}")
    if "dropped_min" in exp and len(res.get("dropped") or []) < exp["dropped_min"]:
        errs.append(f"dropped {res.get('dropped')} has fewer than {exp['dropped_min']}")
    if any(a.get("level") not in ("blocking", "needed", "optional") for a in asks):
        errs.append("an ask without a valid level")
    cost = ((res.get("usage") or {}).get("cost_usd_est"))
    if "max_cost" in exp and (cost is None or cost > exp["max_cost"]):
        errs.append(f"cost {cost} not under {exp['max_cost']}")
    if any(len(a.get("hash") or "") != 12 for a in asks):
        errs.append("an ask without a 12-char hash")
    return errs


def corpus_sid(name):
    """The session id tests/test_corpus.mjs gives a case (sidOf): invented, stable, the shape of a Claude one."""
    h = hashlib.sha1(f"ledgr-corpus:{name}".encode()).hexdigest()
    return f"{h[0:8]}-{h[8:12]}-4{h[13:16]}-8{h[17:20]}-{h[20:32]}"


def corpus_snapshot(case, sid, now_ms):
    """snapshot.json as the writer would have written it before the live reply: given.items (closed ones left out,
    a dismissed one kept, as store.js snapshot() keeps them), then what the declare steps before it declared."""
    given = case.get("given") or {}
    rows = {}

    def num(h):
        try:
            return int(str(h)[1:])
        except ValueError:
            return 0

    def put(handle, src, status, origin, turn):
        rows[handle] = {"id": f"rq_corpus_{handle.lower()}", "handle": handle, "direction": "agent_to_human",
                        "status": status, "text": src["text"], "kind": src.get("kind") or "do",
                        "level": src.get("level") or "needed", "options": src.get("options") or [],
                        "recommended": src.get("recommended"), "blocking": src.get("level") == "blocking",
                        "origin": origin, "sessionId": sid, "anchor": {"sessionId": sid, "turn": turn},
                        "createdTurn": turn, "createdAt": now_ms, "updatedAt": now_ms}
        if status == "dismissed":
            rows[handle]["resolvedAt"] = now_ms

    for it in given.get("items") or []:
        put(it["handle"], it, it.get("status") or "open", it.get("origin") or "tool", it.get("turn") or given.get("turn") or 0)
    nxt = int((given.get("next") or {}).get("A") or 1 + max([0] + [num(h) for h in rows]))
    turn = int(given.get("turn") or 0)
    for step in case["steps"][:case["live"]["reply"]]:
        if step.get("do") == "prompt":
            turn += 1
        if step.get("do") != "declare":
            continue
        hs = (step.get("expect") or {}).get("handles") or []
        for i, it in enumerate(step.get("items") or []):
            h = it.get("repeat_of") if it.get("repeat_of") in rows else hs[i] if i < len(hs) and hs[i] else f"A{nxt}"
            put(h, it, "open", "tool", turn)
            nxt = max(nxt, num(h) + 1)
    items = [r for r in sorted(rows.values(), key=lambda r: num(r["handle"])) if r["status"] not in ("resolved",)]
    return {"v": 1, "updatedAt": now_ms, "items": items, "cold": {}}


def run_corpus(names, live, env, tmp):
    """The corpus's live layer (Asks.md 10.2), or, without --live, its plumbing (each reply reaches the model)."""
    paths = sorted(p for p in glob.glob(os.path.join(CORPUS, "*.json")) if os.path.basename(p) != "at.json")
    cases = [json.load(open(p, encoding="utf-8")) for p in paths]
    unknown = [n for n in names if not any(c.get("name") == n for c in cases)]
    if unknown:
        print(f"FAILED: no such corpus case: {', '.join(unknown)}")
        return 1
    fails = ran = 0
    now_ms = int(time.time() * 1000)
    for case in cases:
        name = case.get("name")
        if (names and name not in names) or not case.get("live"):
            continue
        ran += 1
        sid = corpus_sid(name)
        exp = dict(case["live"])
        step = case["steps"][exp.pop("reply")]
        md, snap = os.path.join(tmp, f"{name}.md"), os.path.join(tmp, f"{name}.snapshot.json")
        with open(md, "w", encoding="utf-8") as f:
            f.write(step["text"])
        with open(snap, "w", encoding="utf-8") as f:
            json.dump(corpus_snapshot(case, sid, now_ms), f)
        t0 = time.monotonic()
        r = subprocess.run(["bash", EXTRACT, "--dry-run", "--text-file", md, "--snapshot", snap, "--session", sid,
                            "--session-name", "corpus"], capture_output=True, text=True, env=env, timeout=120)
        wall = int((time.monotonic() - t0) * 1000)
        try:
            res = json.loads(r.stdout)
        except Exception:
            print(f"FAIL {name}: no JSON ({r.stderr.strip()[-300:]})")
            fails += 1
            continue
        errs = check(res, exp if live else {"source": "error", "error": "no credential"})
        u = res.get("usage") or {}
        print(("PASS " if not errs else "FAIL ") + f"{name}: source={res.get('source')} asks={len(res.get('asks') or [])} "
              f"wall={wall}ms" + (f" in={u.get('input_tokens')} out={u.get('output_tokens')} cost=${u.get('cost_usd_est')}" if u else "")
              + (f" dropped={len(res.get('dropped') or [])}" if res.get("dropped") else "")
              + (f" error={res.get('error')!r}" if res.get("error") else ""))
        for e in errs:
            print(f"     - {e}")
        if live:
            for a in res.get("asks") or []:
                print(f"     [{a.get('level')}/{a['kind']}] {a['text']}"
                      + (f"  quote: “{a['quote'][:90]}{'…' if len(a['quote']) > 90 else ''}”" if a.get("quote") else ""))
            for d in res.get("dropped") or []:
                print(f"     dropped: {d}")
        fails += bool(errs)
    print(f"\n{'OK' if not fails else 'FAILED'}: corpus ({'live' if live else 'offline plumbing'}), {ran} case(s), {fails} failure(s)")
    return 1 if fails else 0


def main(argv):
    live = "--live" in argv
    names = [a for a in argv[1:] if not a.startswith("--")]
    tmp = tempfile.mkdtemp(prefix="ledgr-fx.")
    env = dict(os.environ, LEDGR_DATA=os.path.join(tmp, "data"))
    for k in ("LEDGR_ANTHROPIC_KEY", "LEDGR_INNER", "LEDGR_OPENAI_COMPATIBLE_KEY"):
        env.pop(k, None)
    if not live:
        env["LEDGR_KEYCHAIN_SERVICE"] = "ledgr-test-missing-service"
    if "--corpus" in argv:
        import shutil
        try:
            return run_corpus(names, live, env, tmp)
        finally:
            shutil.rmtree(tmp, ignore_errors=True)
    exps = sorted(glob.glob(os.path.join(FX, "*.json")))
    fails = 0
    for ep in exps:
        name = os.path.basename(ep)[:-5]
        if name.endswith(".snapshot") or (names and name not in names):
            continue
        exp = json.load(open(ep))
        md = long_fixture(tmp) if name == "long" else os.path.join(FX, name + ".md")
        args = [a if not a.endswith(".json") else os.path.join(FX, a) for a in exp.get("args", [])]
        t0 = time.monotonic()
        r = subprocess.run(["bash", EXTRACT, "--dry-run", "--text-file", md] + args, capture_output=True,
                           text=True, env=env, timeout=120)
        wall = int((time.monotonic() - t0) * 1000)
        try:
            res = json.loads(r.stdout)
        except Exception:
            print(f"FAIL {name}: no JSON ({r.stderr.strip()[-300:]})")
            fails += 1
            continue
        errs = check(res, exp["live" if live else "offline"])
        u = res.get("usage") or {}
        info = (f"source={res.get('source')} asks={len(res.get('asks') or [])} wall={wall}ms extract_ms={res.get('ms')}"
                + (f" in={u.get('input_tokens')} out={u.get('output_tokens')} cost=${u.get('cost_usd_est')}" if u else "")
                + (f" dropped={len(res.get('dropped') or [])}" if res.get("dropped") else "")
                + (f" error={res.get('error')!r}" if res.get("error") else ""))
        print(("PASS " if not errs else "FAIL ") + f"{name}: {info}")
        for e in errs:
            print(f"     - {e}")
        if live:
            for a in res.get("asks") or []:
                print(f"     [{a.get('level')}/{a['kind']}] {a['text']}" + (f"  options={a['options']} rec={a['recommended']!r}" if a["options"] else "")
                      + (f"  repeat_of={a['repeat_of_handle']}" if a.get("repeat_of") else "")
                      + (f"  quote({len(a['quote'])}): “{a['quote'][:90]}{'…' if len(a['quote']) > 90 else ''}”" if a.get("quote") else "  (quote dropped)"))
                if a.get("summary"):
                    print(f"       summary({len(a['summary'])}): " + a["summary"].replace("\n", "\n         "))
            for d in res.get("dropped") or []:
                print(f"     dropped: {d}")
        fails += bool(errs)
    import shutil
    shutil.rmtree(tmp, ignore_errors=True)
    print(f"\n{'OK' if not fails else 'FAILED'}: extraction fixtures ({'live' if live else 'offline'}), {fails} failure(s)")
    return 1 if fails else 0


if __name__ == "__main__":
    sys.exit(main(sys.argv))
