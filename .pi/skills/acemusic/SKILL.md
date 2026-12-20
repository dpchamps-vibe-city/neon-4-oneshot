---
name: acemusic
description: Generates songs and instrumentals, makes covers and retakes, exports audio and ABC scores, and manages the song library on the project's existing ACE Music V1 Flash server via HTTP. Use when asked to make, compose, generate, cover, or download a song or work with the ACE Music library. Not for mixing, audio effects, or speech.
compatibility: Requires Bash, curl 7.83 or newer, jq, and network access to the project's ACE Music server.
metadata:
  repository: https://github.com/ACE-Music/ACE-Music-V1-Flash
---

# ACE Music over HTTP

Use the existing service at `http://192.168.0.40:23765`. It serves the ACE Music V1 Flash `/api/sessions` API. Talk to it directly with `curl`; use `jq` for local JSON handling. Do not run the `acemusic` executable, install anything, start a local server, or change the remote service configuration. An unreachable server is a blocker, not a reason to fall back to another host.

Use this setup in each new Bash invocation:

```bash
set -euo pipefail
ACE='http://192.168.0.40:23765'
ace_get() { curl --fail-with-body -sS --connect-timeout 5 --max-time 30 "$ACE$1"; }
ace_post() { curl --fail-with-body -sS --connect-timeout 5 --max-time "${ACE_POST_TIMEOUT:-60}" --json "$2" "$ACE$1"; }
```

## Make a song

1. Check `GET /api/info`. Submit only when `readiness` is `ready`. A busy service queues the song. If warming, wait or report progress; for `failed` or `cold`, check `GET /api/startup` and report the issue rather than restarting or changing the server.
2. Build the request as JSON with `jq`. `caption` is required: describe style, instruments, mood, vocals, and tempo as appropriate. Use `lyrics: ""` for an instrumental and tags like `[Verse]` and `[Chorus]` for vocals. Use `jq --rawfile lyrics "$LYRICS_FILE"` to read a lyrics file. Omit `duration` for automatic length, or set a target in seconds (Flash caps at 600 and may finish earlier). Omit `seed` to let the server pick one. Set `abc: true` to generate an ABC score, or add `music: false` for score only. Keep server sampling defaults unless asked otherwise.

```bash
ace_get /api/info | jq -e 'if .readiness == "ready" then {readiness, busy, queued} else error("server is \(.readiness)") end'
payload=$(jq -n --arg caption 'Whimsical instrumental folk, soft harp, wooden flute and light chimes' \
  '{caption: $caption, lyrics: "", duration: 30}')
job=$(ace_post /api/sessions "$payload")
jq -e 'select(.id | type == "string") | {id, status, batch, seed: .options.seed}' <<< "$job"
```

3. Keep the full `id` returned by the server. Set the request's `batch` to the number of songs only when multiple songs are requested; the response's `batch` lists their IDs. `concurrency` controls how many queued songs can run together, not how many are created. Do not resubmit automatically after a timeout or connection loss: the server may already have accepted the job. Inspect `GET /api/info` and the library for it first.
4. Poll `GET /api/sessions/{id}` every few seconds while status is `created`, `queued`, `running`, or `pausing`. Use a bounded background wait for long generations. Stop polling on `complete`, `paused`, `stopped`, or `failed`. If you stop waiting locally, report the ID and known state; that does not cancel the job. For plans, progress, and failure messages, see [events](references/http-api.md#events).

## Download and report

After `complete`, use the audio endpoint matching the requested output extension: `flac`, `mp3`, or `wav`. Default to FLAC (48 kHz stereo). Use the requested local path, or choose a new filename in the project; don't overwrite an existing file without permission. For paused or stopped songs, export only if partial audio was requested and label it as partial. For score-only jobs, save the ABC score instead of requesting audio.

```bash
# Set ID to the full session ID from the API response.
FORMAT=flac
OUT=folk.flac
[[ ! -e "$OUT" && ! -L "$OUT" ]]
curl --fail -sS --connect-timeout 5 --max-time 180 --remove-on-error \
  --output "$OUT" "$ACE/api/sessions/$ID/$FORMAT"
[[ -s "$OUT" ]]
```

Report the local file path and session ID, plus the seed or score path if useful. HTTP errors are usually JSON with an `error` field; a route missing on this server can return HTML 404. A 503 means the model is not ready or unavailable; inspect `/api/info`. For failed sessions, read their `error` events rather than downloading a nonexistent result.

## Other workflows

Read [the HTTP workflow reference](references/http-api.md) for covers, score export, retakes, pause/resume/stop, library, prompts, examples, and benchmarks. Use full session IDs, not CLI-style prefixes or titles. Operate on the requested song only; do not stop someone else's job or delete library entries as incidental cleanup.
