#!/bin/bash
# ledgr list and detail unit tests (Node, docs/design/Detail.md 6.1-6.2): tests/test_list.mjs (listing.js:
# rows, state words, the cursor), tests/test_detail.mjs (detailing.js, words.js, fixtures.js: the
# dialog's props, spec, verbatim text, closesAfterStage, mergeClosed) and tests/test_settings.mjs (the
# settings dialog and the text scale, 2026-11-10: the scale's clamp and rounding, the rows, editConfig's
# compare-and-swap, every text size scaled) and tests/test_links.mjs (links.js and opener.js, 2026-11-10: the
# paths found and linked, the links parsed back, where a path is looked for, the opener's argv, a recording
# exec) and tests/test_clip.mjs (2026-11-23: the shipped opener.js CLIP_SCRIPT run for real by /usr/bin/osascript
# on private named pasteboards it makes and releases; the general clipboard never touched; skipped off macOS) and
# tests/test_body_choice.mjs and tests/test_body_checklist.mjs (2026-12-08: the ask dialog's two bodies,
# body-choice.js and body-checklist.js, each in a file of its own so their next pieces can be built side by side).
# Each builds its own scratch folder with a stub `herdr` (no argument). No Herdr window, no files outside a temp
# folder, no process started but test_clip's osascript runs and test_body_checklist's one python3 -I -B run of
# bin/lib/ledgr_landing.py (2026-12-08: a checklist's draft through the answer sheet and the landing parser), and
# test_detail's one such run (2026-12-10: the answers of two turns staged as one sheet and landed, each once).
# One summary line last (run-all.sh shows the last line).   bash tests/test-detail.sh
export PATH="/opt/homebrew/bin:/usr/local/bin:/usr/bin:/bin:/usr/sbin:/sbin"
cd "$(dirname "$0")/.." || exit 1
NODE=$(command -v node) || { echo "SKIP: list and detail tests (no node on PATH)"; exit 0; }
rc=0; oks=(); fails=""
for t in list detail settings links clip body_choice body_checklist; do
  f="tests/test_$t.mjs"
  if [ ! -f "$f" ]; then
    who="the settings dialog's"; [ "$t" = list ] && who="Builder A's"; [ "$t" = detail ] && who="Builder B's"; [ "$t" = links ] && who="the links'"; [ "$t" = clip ] && who="the clipboard script's"
    [ "$t" = body_choice ] && who="the choice body's"; [ "$t" = body_checklist ] && who="the checklist body's"
    echo "$f missing ($who test)"
    fails="${fails:+$fails, }$t (missing)"; rc=1; continue
  fi
  out=$("$NODE" "$f" 2>&1); r=$?
  if [ "$r" = 0 ]; then oks+=("$(printf '%s\n' "$out" | tail -1)"); else printf '%s\n' "$out" | tail -8; fails="${fails:+$fails, }$t"; rc=1; fi
done
# All passed: list's line, then detail's, settings', links', the clipboard script's and the two bodies' (as test-nav.sh
# joins nav's and compose's).
if [ "$rc" = 0 ]; then d="${oks[1]#OK: }"; s="${oks[2]#OK: }"; l="${oks[3]#OK: }"; c="${oks[4]#OK: }"; bc="${oks[5]#OK: }"; bk="${oks[6]#OK: }"
  echo "${oks[0]%, 0 failure(s)}; ${d%, 0 failure(s)}; ${s%, 0 failure(s)}; ${l%, 0 failure(s)}; ${c%, 0 failure(s)}; ${bc%, 0 failure(s)}; $bk"
else echo "FAIL: list, detail, settings, links, clip and body tests: $fails"; fi
exit $rc
