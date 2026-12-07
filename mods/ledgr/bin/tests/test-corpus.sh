#!/bin/bash
# ledgr asks regression corpus, deterministic layer (docs/design/Asks.md 10.1): tests/test_corpus.mjs (Node, with
# python3 for the MCP server and the Stop path, tests/corpus_extract.py) on the cases in fixtures/corpus/, each on
# a scratch ledgr-data of its own (removed at the end). No Herdr window, no Claude, no Keychain read, no model call.
# A case with green_from at or below fixtures/corpus/at.json's "at" must pass, any other must fail.
# One summary line last (run-all.sh shows the last line).   bash tests/test-corpus.sh [--at N] [--verbose] [case…]
export PATH="/opt/homebrew/bin:/usr/local/bin:/usr/bin:/bin:/usr/sbin:/sbin"
cd "$(dirname "$0")/.." || exit 1
NODE=$(command -v node) || { echo "SKIP: corpus (no node on PATH)"; exit 0; }
PY="${LEDGR_PYTHON:-}"
if [ -z "$PY" ] || [ ! -x "$PY" ]; then for PY in /opt/homebrew/bin/python3 /usr/local/bin/python3 /usr/bin/python3; do [ -x "$PY" ] && break; done; fi
export LEDGR_PYTHON="$PY"
out=$("$NODE" tests/test_corpus.mjs "$@" 2>&1); rc=$?
case " $* " in
  *" --verbose "*|*" -v "*) printf '%s\n' "$out" ;;
  *) if [ "$rc" = 0 ]; then printf '%s\n' "$out" | tail -1; else printf '%s\n' "$out" | grep -v '^    at ' | tail -25; fi ;;
esac
[ "$rc" = 0 ] || echo "FAIL: corpus"
exit $rc
