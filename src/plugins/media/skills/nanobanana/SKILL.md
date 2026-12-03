---

name: nanobanana
description: Generates or edits an image in the Gemini web app (Nano Banana) through the user's signed-in Chrome, at no API cost - text prompt in, PNG or JPG file out. Use when the user wants an image, illustration or graphic from a prompt ("wygeneruj obrazek", "zrób grafikę"), or a fix to the image generated last ("więcej kontrastu", "zmień styl").
allowed-tools: Bash(${CLAUDE_SKILL_DIR}/scripts/nanobanana.sh *), Read
---

# nanobanana

One job: a text prompt becomes an image file generated in the Gemini web app. The skill knows nothing about the project, brand or file naming; the caller decides those.

## Requirements (once, on the user's side)

1. Chrome 144+ with remote debugging on: `chrome://inspect/#remote-debugging`.
2. A Google account signed in in that Chrome (`https://gemini.google.com/app` opens a chat).
3. On `PATH`: `chrome-devtools-axi`, `deno`, `python3`, `sips` (macOS).

The script opens a tab in the user's real Chrome and types in it; the user sees it on screen. Tell them not to click in that tab while it generates.

## Run

```bash
"${CLAUDE_SKILL_DIR}/scripts/nanobanana.sh" --out <file.png> <<'EOF'
<prompt>
EOF
```

Flags:

- `--out <file>` - required; `.png` or `.jpg` sets the format.
- `--mode <name>` - the Gemini mode picked before sending (default `Pro`). A weaker mode ignores most of the prompt and barely edits, so keep the default unless the user asks otherwise.
- `--continue` - follow up in the last chat instead of a new one, for iterations ("more contrast", "make the note readable").
- `--keep-watermark` - keep the Gemini star in the bottom right corner.
- `--timeout <s>` - how long to wait for the image (default 180).

Pass the prompt on stdin, in a quoted heredoc. Do not add "generate an image": Gemini reads the intent from the scene description.

On success stdout is `<file> <width>x<height>`, the full size from the "download full size image" button (typically 2816x1536).

## Exit codes and what to tell the user

| Code | Meaning                                                                                   | What the user does                                               |
| ---- | ----------------------------------------------------------------------------------------- | ---------------------------------------------------------------- |
| 1    | wrong arguments, empty prompt or a tool missing from `PATH`                               | fix the call                                                     |
| 2    | no connection to Chrome                                                                   | turn on remote debugging: `chrome://inspect/#remote-debugging`   |
| 3    | not signed in to Google                                                                   | sign in to gemini.google.com in Chrome                           |
| 4    | daily image generation limit                                                              | wait until tomorrow, or pick another mode                        |
| 5    | no image within the timeout (Gemini answered with text or still generates)                | check the Gemini tab; rephrase the prompt as a scene description |
| 6    | download or validation failed (no file, image under 1024 px)                              | check the browser's download folder and the Gemini tab           |
| 7    | the requested mode is unavailable (not in the menu or disabled, e.g. after the Pro limit) | try later or pass another `--mode`                               |

Show the stderr message to the user verbatim and add the action from the table.

## After generating

1. `Read` the output file and look at the image.
2. Judge in 2-3 sentences whether it matches the prompt: composition, legibility of text, palette, artifacts.
3. When the user wants changes, run again with `--continue` and a short corrective prompt, into a new file. The chat keeps its context, so do not repeat the whole description.

## How it works

`scripts/nanobanana.sh` connects to Chrome through `chrome-devtools-axi` (session `nanobanana`, auto-connect), picks the mode from the mode menu, pastes the prompt into the Gemini editor, waits for a new image, clicks the full-size download, moves the file out of the download folder, converts it to the format of `--out`, checks its size and removes the Gemini star (`scripts/remove_watermark.deno.mjs`, OpenCV inpainting). The last chat's URL is kept in `${XDG_STATE_HOME:-$HOME/.local/state}/nanobanana/last_chat` for `--continue`.

The Gemini UI selectors sit in one block at the top of the script: when the Gemini markup changes, fix them there.
