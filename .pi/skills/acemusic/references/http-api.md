# ACE Music HTTP workflows

These examples use the `ACE`, `ace_get`, and `ace_post` Bash setup in [SKILL.md](../SKILL.md). All requests go to the same server. Set `ID` to the full 32-character hex session ID; look up a title instead of sending it as an ID. JSON POST bodies are limited to 64 KB. Audio uploads and exports are binary, not JSON.

## Events

```bash
ace_get "/api/sessions/$ID/events?since=0&progress=1" |
  jq '{status, progress, next: .events[-1].seq, details: [.events[] | select(.event == "metadata" or .event == "warning" or .event == "error")]}'
```

`since=0` starts at the beginning. On subsequent calls use the last event's `seq`; keep the old cursor if no events arrived. Read additional pages when a page contains 256 events, including on terminal status if looking for a final error. The `progress` snapshot is optional and can be null; it does not advance the cursor. If present, report its `stage` and `current / total`, or just `current` if the total is unknown. `metadata` is the planned tempo, key, meter, and duration, not the final audio length. `error` and `warning` events contain `message`.

## Song control and retakes

| Action | JSON POST relative to `/api/sessions/{id}` |
| --- | --- |
| Pause at the next safe point | `/pause` with `{}`; wait for `paused` |
| Continue a paused song | `/resume` with `{}`; follow the same ID |
| Stop and keep generated audio | `/stop` with `{}` |
| Keep the first 30 seconds and regenerate the rest | `/retake` with `{"seconds":30,"seed":43}` (seed optional) |
| Keep the opening bars and regenerate the rest | `/retake` with `{"abc_prefix":"X:1\n…","seed":43}` |

For example, `ace_post "/api/sessions/$ID/pause" '{}'`. A retake requires an inactive source; don't pause or stop a running job without authorization. The response contains a new ID and leaves the original intact. Follow and download the new session like any other generation.

## Scores and covers

`POST /api/sessions/{id}/score` with `{}` returns `abc`, `source`, and `seconds` for a finished song. It returns the existing ABC score if there is one, or uses the server's SheetSage2 installation to transcribe and cache the score. Check `GET /api/cover` for `ready` when transcription is needed. If the server returns 409 with `install: true`, report the missing server-side dependency. This HTTP workflow exports ABC, not MIDI or MusicXML.

```bash
score=$(ACE_POST_TIMEOUT=600 ace_post "/api/sessions/$ID/score" '{}')
# For score export, choose a new local output path:
abc=$(jq -er '.abc | strings | select(length > 0)' <<< "$score")
(set -o noclobber; printf '%s\n' "$abc" > song.abc)
```

For a cover, use a completed library recording or upload the user-provided audio first (see [upload](#upload)). Fetch the score as above. Submit a new song with the new `caption`, the returned `abc` as `score`, and the original `seconds` as `duration`. Pass the original lyrics explicitly if they should carry over (`GET /api/sessions/{id}` exposes them under `options.lyrics` when available); use empty lyrics for an instrumental. If the user provides ABC directly, send it as `score` with `jq --rawfile score "$ABC_FILE"`. No transcription call is needed in that case.

```bash
payload=$(jq -ce --arg caption 'Acoustic jazz trio, brushed drums and upright bass' \
  '{caption: $caption, score: .abc, duration: .seconds, lyrics: ""}' <<< "$score")
ace_post /api/sessions "$payload"
```

## Library and prompts

| Task | Request |
| --- | --- |
| Search songs by text | `GET /api/sessions?q=…&sort=newest&offset=0`; URL-encode `q` |
| Read a song's title, caption, lyrics, seed, or settings | `GET /api/sessions/{id}`; read `song` and `options` |
| Re-export a song | `GET /api/sessions/{id}/flac`, `/mp3`, or `/wav` to a local file |
| Change title, rating (`-1`, `0`, `1`), or workspace | `POST /api/sessions/{id}/song` with the fields to change; `caption` and `lyrics` are editable for uploaded audio |
| Read workspaces and playlists | `GET /api/library` |
| Change workspaces and playlists | `POST /api/library` with `action: "create_workspace"` or `"create_playlist"` and `name`; for `rename_workspace` / `rename_playlist` send `id` and `name`; for `delete_workspace` / `delete_playlist` send `id`; for `add_song` / `remove_song` send playlist `id` and session `song` |
| Delete a song permanently | `POST /api/library` with `{"action":"delete_song","id":"…"}` after generation finishes or pauses; only on explicit request |
| Browse built-in prompts | `GET /examples.json`; filter the array locally by `id`, `language`, or `style` |
| List saved prompts | `GET /api/prompts` |
| Save/update/delete a prompt | `POST /api/prompts` with `action: "save"` and `caption`, `lyrics`, `name` (optional `language`, `style`); for `update` pass `id` and changed fields, for `delete` pass `id` |

The song list returns `sessions` (up to 20) and `more`. Increase `offset` by 20 until `more` is false. Use `workspace` or `playlist` to filter by ID and `source=1` for model/upload details. Show choices if a title matches more than one plausible song. To run a prompt, submit its `caption` and `lyrics` as a normal generation request, applying any requested overrides.

```bash
curl --fail-with-body -sS --connect-timeout 5 --max-time 30 --get \
  --data-urlencode 'q=evening jazz' --data-urlencode 'offset=0' "$ACE/api/sessions" |
  jq '{more, sessions: [.sessions[] | {id, title, status, seconds}]}'
```

### Upload

Only send a local file the user asked to use. Upload persists the audio in the remote library; the server reads title and lyrics from its tags if available. Use the response's `id` for further requests. Send raw audio bytes, not multipart form data. The filename and optional `X-Workspace` ID must be URL-encoded.

```bash
# Set INPUT to the local audio path.
filename=$(jq -nr --arg name "${INPUT##*/}" '$name | @uri')
curl --fail-with-body -sS --connect-timeout 5 --max-time 180 \
  -H "X-Filename: $filename" -H 'Content-Type: application/octet-stream' \
  --data-binary "@$INPUT" "$ACE/api/library/upload"
```

## Benchmarks

Run only on request; a benchmark occupies the service and requires an idle generation queue. Inspect `GET /api/profile/options` first. `POST /api/profile` with `{}` starts the default run; `{"full":true}` starts the full matrix. Keep the returned report ID. Poll `GET /api/profile?id=ID&compact=1`, list reports with `GET /api/profile/history`, compare with `GET /api/profile?id=ID&compare=OTHER_ID`, or download Markdown from `GET /api/profile/report.md?id=ID`. To stop the requested benchmark, send `POST /api/profile/stop` with `{"id":"ID"}`.

Source: [Upstream HTTP API](https://github.com/ACE-Music/ACE-Music-V1-Flash/blob/main/docs/API.md). Use the installed server's responses as the source of truth if they differ.
