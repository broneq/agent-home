#!/usr/bin/env bash
# nanobanana.sh - generate an image in Gemini (Nano Banana) web UI through the
# user's logged-in Chrome and save it to a file. No API key, no cost.
#
# Usage:
#   nanobanana.sh --out <file.png> [--continue] [--mode <name>] [--keep-watermark] [--timeout <s>] < prompt.txt
#
#   --out <file>       output image (extension .png or .jpg decides the format)
#   --continue         send the prompt as a follow-up in the last chat instead of a new one
#   --mode <name>      Gemini mode to select before sending (default "Pro"); matched
#                      as a whole word against the mode menu item text
#   --keep-watermark   skip the Gemini sparkle removal (remove_watermark.deno.mjs)
#   --timeout <s>      max seconds to wait for the image (default 180)
#
# Exit codes:
#   1  usage error / empty prompt
#   2  cannot connect to Chrome (remote debugging off)
#   3  not logged in to Google
#   4  Gemini daily image limit reached
#   5  no image within timeout (Gemini answered with text only or is still busy)
#   6  download or validation failed (file missing, smaller than MIN_SIZE px)
#   7  requested Gemini mode not available (missing or disabled in the mode menu)
#
# Requirements: chrome-devtools-axi, deno, sips (macOS), python3.
# Chrome must have remote debugging enabled: chrome://inspect/#remote-debugging

set -euo pipefail

# ---------------------------------------------------------------------------
# Gemini UI selectors - the only place to touch when Gemini changes its markup
# ---------------------------------------------------------------------------
GEMINI_URL="https://gemini.google.com/app"
SEL_EDITOR='.ql-editor'                                   # prompt input (Quill)
SEL_IMAGE='generated-image img'                           # generated image preview
SEL_RESPONSE='model-response'                             # one model answer
RE_DOWNLOAD_BTN='^(pobierz obraz|download.*image)'        # aria-label of the full-size download button (pl/en)
RE_DONE_BTN='^(dobra odpowied|good response)'             # aria-label of the feedback button = answer finished (pl/en)
RE_MODE_BTN='selektor trybu|mode (picker|selector)'        # aria-label of the mode picker button (pl/en)
SEL_MODE_ITEM='[role=menuitem]'                           # one entry in the mode menu
RE_LIMIT='limit|osi[aą]gn|wyczerp|quota|reached|try again tomorrow|spr[oó]buj .*jutro'
DOWNLOAD_GLOB="$HOME/Downloads/Gemini_Generated_Image_*"  # where Chrome puts the download
MIN_SIZE=1024

# ---------------------------------------------------------------------------
export CHROME_DEVTOOLS_AXI_AUTO_CONNECT=1
export CHROME_DEVTOOLS_AXI_SESSION=nanobanana

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
STATE_DIR="${XDG_STATE_HOME:-$HOME/.local/state}/nanobanana"
STATE_FILE="$STATE_DIR/last_chat"
OUT=""
CONTINUE=0
KEEP_WATERMARK=0
TIMEOUT=180
MODE="Pro"

die() { echo "nanobanana: $2" >&2; exit "$1"; }

while [[ $# -gt 0 ]]; do
  case "$1" in
    --out) OUT="$2"; shift 2 ;;
    --continue) CONTINUE=1; shift ;;
    --mode) MODE="$2"; shift 2 ;;
    --keep-watermark) KEEP_WATERMARK=1; shift ;;
    --timeout) TIMEOUT="$2"; shift 2 ;;
    -h|--help) sed -n '2,27p' "$0"; exit 0 ;;
    *) die 1 "unknown argument: $1" ;;
  esac
done

[[ -n "$OUT" ]] || die 1 "--out <file> is required"
PROMPT="$(cat)"
[[ -n "${PROMPT// /}" ]] || die 1 "empty prompt on stdin"
command -v chrome-devtools-axi >/dev/null || die 1 "chrome-devtools-axi not found in PATH"
command -v deno >/dev/null || die 1 "deno not found in PATH"

# --- 1. preflight: Chrome reachable -----------------------------------------
PAGES="$(chrome-devtools-axi pages 2>&1 || true)"
if grep -q "Could not connect" <<<"$PAGES"; then
  die 2 "cannot connect to Chrome. Enable remote debugging: open chrome://inspect/#remote-debugging in Chrome and turn it on."
fi

# --- 2. pick the tab ---------------------------------------------------------
if [[ $CONTINUE -eq 1 && -s "$STATE_FILE" ]]; then
  CHAT_URL="$(cat "$STATE_FILE")"
  PAGE_ID="$(grep -F ",$CHAT_URL" <<<"$PAGES" | head -1 | sed -E 's/^ *([0-9]+),.*/\1/' || true)"
  if [[ -n "$PAGE_ID" ]]; then
    chrome-devtools-axi selectpage "$PAGE_ID" >/dev/null
  else
    chrome-devtools-axi newpage "$CHAT_URL" >/dev/null
  fi
else
  [[ $CONTINUE -eq 1 ]] && echo "nanobanana: no previous chat, starting a new one" >&2
  # newpage opens the tab but can fail to select it ("No page is currently selected"),
  # so always select the newest tab with the Gemini start URL explicitly
  chrome-devtools-axi newpage "$GEMINI_URL" >/dev/null 2>&1 || true
  NEW_ID="$(chrome-devtools-axi pages 2>&1 | grep -F ",$GEMINI_URL," | sed -E 's/^ *([0-9]+),.*/\1/' | sort -n | tail -1)"
  [[ -n "$NEW_ID" ]] || die 2 "could not open a new Gemini tab"
  chrome-devtools-axi selectpage "$NEW_ID" >/dev/null
fi

# --- 3. send prompt, wait for the image, click download ----------------------
MODE_JSON="$(python3 -c 'import json,sys; print(json.dumps(sys.argv[1]))' "$MODE")"
MODE_RE_JSON="$(python3 -c 'import json,re,sys; print(json.dumps(r"(^|\s)" + re.escape(sys.argv[1]) + r"(\s|$)"))' "$MODE")"
# Flatten to one line: a newline inserted into Gemini's editor acts as Enter and sends
# the message early, so only the first line of a multi-line prompt would reach Gemini.
PROMPT_JSON="$(python3 -c 'import json,sys; print(json.dumps(" ".join(sys.stdin.read().split()), ensure_ascii=False))' <<<"$PROMPT")"
MARKER="$(mktemp)"
touch "$MARKER"

RESULT="$(chrome-devtools-axi run <<EOF
const sleep = ms => new Promise(r => setTimeout(r, ms));
const deadline = Date.now() + ${TIMEOUT} * 1000;
const main = async () => {

// wait for the editor (also detects the login redirect)
let editorReady = false;
for (let i = 0; i < 40; i++) {
  const st = await page.eval(() => ({
    href: location.href,
    editor: !!document.querySelector('${SEL_EDITOR}'),
  }));
  if (st.href.includes('accounts.google.com')) { console.log('NB_STATUS=3'); return; }
  if (st.editor) { editorReady = true; break; }
  await sleep(500);
}
if (!editorReady) { console.log('NB_STATUS=5 editor not found'); return; }

// select the Gemini mode; a weak one (e.g. Flash-Lite) ignores most of the prompt
const modeOpened = await page.eval(() => {
  const b = [...document.querySelectorAll('button')].find(b => /${RE_MODE_BTN}/i.test(b.getAttribute('aria-label') || ''));
  if (!b) return false;
  b.click();
  return true;
});
if (!modeOpened) { console.log('NB_STATUS=7 mode picker not found'); return; }
await sleep(800);
const picked = await page.eval(() => {
  const re = new RegExp(${MODE_RE_JSON}, 'i');
  const text = e => e.innerText.replace(/\s+/g, ' ').trim();
  const items = [...document.querySelectorAll('${SEL_MODE_ITEM}')];
  const it = items.find(e => re.test(text(e)));
  if (!it) return 'missing, menu has: ' + items.map(text).join(' | ');
  if (it.getAttribute('aria-disabled') === 'true') return 'disabled: ' + text(it);
  it.click();
  return 'ok';
});
if (picked !== 'ok') { await page.press('Escape'); console.log('NB_STATUS=7 ' + ${MODE_JSON} + ' ' + picked); return; }
await sleep(800);

const baseline = await page.eval(() => ({
  images: document.querySelectorAll('${SEL_IMAGE}').length,
  responses: document.querySelectorAll('${SEL_RESPONSE}').length,
}));

await page.eval(() => {
  const ed = document.querySelector('${SEL_EDITOR}');
  ed.focus();
  document.execCommand('selectAll', false, null);
  document.execCommand('delete', false, null);
  document.execCommand('insertText', false, ${PROMPT_JSON});
});
await sleep(300);
const typed = await page.eval(() => document.querySelector('${SEL_EDITOR}').innerText.replace(/\s+/g, ' ').trim().length);
if (Math.abs(typed - ${PROMPT_JSON}.length) > 5) {
  console.log('NB_STATUS=1 prompt not fully inserted into the editor (' + typed + ' of ' + ${PROMPT_JSON}.length + ' chars)');
  return;
}
await page.press('Enter');

let status = '5 timeout waiting for image';
while (Date.now() < deadline) {
  await sleep(3000);
  const st = await page.eval(() => {
    const imgs = [...document.querySelectorAll('${SEL_IMAGE}')];
    const loaded = imgs.filter(i => i.naturalWidth > 0).length;
    const resp = [...document.querySelectorAll('${SEL_RESPONSE}')];
    const lastEl = resp.length ? resp[resp.length - 1] : null;
    const last = lastEl ? lastEl.innerText.replace(/\\s+/g, ' ').slice(0, 300) : '';
    const done = !!lastEl && [...lastEl.querySelectorAll('button')].some(b => /${RE_DONE_BTN}/i.test(b.getAttribute('aria-label') || ''));
    return { total: imgs.length, loaded, responses: resp.length, last, done };
  });
  if (st.loaded > baseline.images) { status = '0'; break; }
  if (st.total > baseline.images) continue;            // image is still loading
  if (st.responses === baseline.responses) continue;   // answer not started yet
  if (/${RE_LIMIT}/i.test(st.last)) { status = '4 ' + st.last; break; }
  if (st.done) { status = '5 answer without image: ' + st.last; break; }
}
if (status !== '0') { console.log('NB_STATUS=' + status); return; }

const clicked = await page.eval(() => {
  const re = /${RE_DOWNLOAD_BTN}/i;
  const btns = [...document.querySelectorAll('button')].filter(b => re.test(b.getAttribute('aria-label') || ''));
  if (!btns.length) return false;
  btns[btns.length - 1].click();
  return true;
});
if (!clicked) { console.log('NB_STATUS=6 download button not found'); return; }
console.log('NB_CHAT=' + await page.eval(() => location.href));
console.log('NB_STATUS=0');
};
await main();
EOF
)" || true

STATUS_LINE="$(grep '^NB_STATUS=' <<<"$RESULT" | tail -1 | cut -d= -f2- || true)"
CODE="${STATUS_LINE%% *}"
case "$CODE" in
  0) ;;
  1) die 1 "${STATUS_LINE#* }" ;;
  3) die 3 "not logged in to Google. Log in at $GEMINI_URL in Chrome and retry." ;;
  4) die 4 "Gemini image limit reached: ${STATUS_LINE#* }" ;;
  5) die 5 "no image generated: ${STATUS_LINE#* }" ;;
  6) die 6 "${STATUS_LINE#* }" ;;
  7) die 7 "Gemini mode not available: ${STATUS_LINE#* }" ;;
  *) die 5 "unexpected chrome-devtools-axi output: $(tail -3 <<<"$RESULT")" ;;
esac

mkdir -p "$STATE_DIR"
grep '^NB_CHAT=' <<<"$RESULT" | tail -1 | cut -d= -f2- | sed 's/[?#].*$//' > "$STATE_FILE"

# --- 4. pick up the downloaded file -----------------------------------------
DOWNLOADED=""
for _ in $(seq 1 60); do
  DOWNLOADED="$(find "$(dirname "$DOWNLOAD_GLOB")" -maxdepth 1 -name "$(basename "$DOWNLOAD_GLOB")" -newer "$MARKER" ! -name '*.crdownload' 2>/dev/null | head -1)"
  [[ -n "$DOWNLOADED" ]] && break
  sleep 1
done
rm -f "$MARKER"
[[ -n "$DOWNLOADED" ]] || die 6 "download did not appear in $(dirname "$DOWNLOAD_GLOB")"

# --- 5. convert to the requested format, validate ---------------------------
mkdir -p "$(dirname "$OUT")"
case "${OUT##*.}" in
  png|PNG) sips -s format png "$DOWNLOADED" --out "$OUT" >/dev/null ;;
  jpg|jpeg|JPG|JPEG) sips -s format jpeg "$DOWNLOADED" --out "$OUT" >/dev/null ;;
  *) mv -f "$DOWNLOADED" "$OUT" ;;
esac
[[ -f "$DOWNLOADED" ]] && rm -f "$DOWNLOADED"

WIDTH="$(sips -g pixelWidth "$OUT" | awk '/pixelWidth/ {print $2}')"
HEIGHT="$(sips -g pixelHeight "$OUT" | awk '/pixelHeight/ {print $2}')"
if [[ "$WIDTH" -lt "$MIN_SIZE" && "$HEIGHT" -lt "$MIN_SIZE" ]]; then
  die 6 "image too small: ${WIDTH}x${HEIGHT} (expected >= ${MIN_SIZE}px on the longer side)"
fi

# --- 6. remove the Gemini sparkle --------------------------------------------
if [[ $KEEP_WATERMARK -eq 0 ]]; then
  "$SCRIPT_DIR/remove_watermark.deno.mjs" "$OUT" "$OUT" >/dev/null
fi

echo "$OUT ${WIDTH}x${HEIGHT}"
