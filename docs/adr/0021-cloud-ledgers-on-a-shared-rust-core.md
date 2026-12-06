# ADR-0021 — Cloud Ledgers are ledger folders served by the same Rust core

**Status:** Accepted (not yet built)
**Date:** 2026-12-07

## Context

The web edition (map: _Grimoire on the web_, issue #242) adds the **Cloud Ledger**: a
ledger kept on the owner's server, opened from a browser or from the desktop app. The
server is one Docker container on a home Proxmox machine, reached at `larront.com`
through a Cloudflare Tunnel. Cloudflare handles HTTPS and caps a request body at about
100 MB (issue #246).

The desktop backend is shaped for one ledger per process: one `AppLedger` mutex, a
process-wide echo registry, one Ledger Watcher (issue #245). But 110 of its 139 commands
already work in ledger-relative paths and ids, and their bodies already sit in `*_inner`
functions that take an `OpenLedger` rather than Tauri state.

## Decision

1. **One Rust core, two shells.** The ledger code (domain, database, search, note
   writes, format migration, salvage, and the command bodies) moves into a core crate
   with no Tauri dependency. The **desktop shell** (`src-tauri`) wraps it in Tauri
   commands, as today. A new **server shell** (an HTTP server) wraps the same functions.
   Both are generated from **one list of ledger-work commands**, so a command can't exist
   in one and not the other. The core emits events through a trait. On desktop that is
   `AppHandle::emit`; on the server it broadcasts to the ledger's open connections.
2. **A Cloud Ledger is a ledger folder in the Local Ledger format** (`.md` notes,
   `.grimoire/` with its SQLite database, Tantivy index, media and prefs) at
   `/data/ledgers/<ledger id>/` on one Docker volume. The folder is named by id, not by
   the ledger's name. A separate `/data/server.db` holds accounts and who owns which
   ledger. A ledger's size on disk is what the storage cap counts.
3. **Many open ledgers, one process.** The server keeps a registry of open ledgers, each
   with its own copy of today's `LedgerState` behind its own lock. A ledger opens on
   first use, running the same open path as desktop (format check, reconcile with disk),
   and closes after about 10 idle minutes, taking the closing snapshot it takes today.
   Calls to one ledger queue behind each other as on desktop; different ledgers run in
   parallel. The echo registry becomes per ledger. **No watcher runs on the server.**
   Nothing else edits those folders.
4. **One frontend, two transports.** The Command Wrapper (ADR-0009, ADR-0010) routes by
   the open ledger's kind: Tauri `invoke` for a Local Ledger, and for a Cloud Ledger an
   HTTPS `POST /api/ledgers/{id}/commands/{name}` with the same argument object. A
   success is the same JSON. An error is the same `ERR_CODE:`-prefixed string, so the
   error posture is unchanged. The generated bindings remain the one source of types.
   Backend events reach the frontend over one WebSocket per open Cloud Ledger, carrying
   the Ledger Event Contract's names and payloads.
5. **Desktop reaches a Cloud Ledger from its webview, directly**, over that same
   transport. Its Rust side stays about Local Ledgers and the device. These stay on the
   computer: the recent list (Cloud entries recorded by id), app prefs, open tabs
   (keyed by ledger id), window state and logs. (Statblock presets were listed here too;
   ADR-0025 moved them into the ledger.)
6. **Media by signed link.** For a Cloud Ledger, the commands that return a media path
   (`get_audio/image/pdf_absolute_path`) return a short-lived link signed for one ledger
   and one file instead. The server serves it with Range support. The map image uses the
   same link instead of `get_map_image_data_url`. One frontend helper turns either answer
   into a `src`: `convertFileSrc` for a path, the link as it is for a link. A signed link
   works in `<img>`, `<audio>` and PDF.js in both the browser and the desktop webview.
   The webview can't send the browser's sign-in cookie to the server, which is why a
   plain cookie-protected URL won't do.
7. **Uploads are raw bytes**, not a JSON `number[]`, on both transports. **One file may
   be at most 100 MB on a Cloud Ledger** (Cloudflare's limit), refused with a plain "too
   big for a Cloud Ledger" message. There are no chunked uploads.
8. **One server, built in.** Both editions know one server, `grimoire.larront.com`, with
   no field to type an address into. The same container serves the web edition's built
   frontend at `/` and the API at `/api`, so the browser is first-party and a single
   image carries one version of both.
9. **The signed-out Sample Ledger** is a throwaway copy made on the server for each
   visitor, through the same registry. Uploads are switched off in it. It's wiped after
   an hour unused, and only a few dozen may exist at once; past that, the visitor is told
   it's busy and to try again shortly.
10. **Stored in plain files.** Ledgers aren't encrypted at rest, so the server's owner
    could read them. Friends are told so where they sign up.

## Rejected

- **A new backend for the server** (another language, or another storage model such as
  notes as database rows). It would mean writing the ledger logic twice and keeping the
  copies in step, against the release-together rule. It would also make copying a ledger
  between Local and Cloud a conversion instead of a file copy.
- **Desktop sending Cloud Ledger calls through its Rust side.** That would add a second
  cloud client to keep in step with the browser's, for no gain to the GM.
- **Media through cookies or through `fetch` into blob URLs.** Cookies don't reach the
  server from the desktop webview. Blobs hold whole files in memory, which is what the
  iPad can least afford.
- **Chunked uploads.** They cost real code to get past a limit few single files reach.
- **Encryption at rest that even the owner can't read.** It would rule out server-side
  search and most of this design, for a friends-only service.
- **Signed-out visitors limited to a read-only sample.** It would break the settled
  premise that they can explore it like the real thing.

## Consequences

- Building this starts with a refactor of `src-tauri`: command bodies take
  `&AppLedger`/`OpenLedger` and an event sink instead of `State` and `AppHandle`.
- Backups, the storage cap, format migrations and database salvage all work on a
  folder, using code that already exists.
- Copying a ledger in either direction moves files. A Local Ledger with any file over
  100 MB can't be copied whole to the cloud.
- An outage at the owner's house means every Cloud Ledger is unreachable. The
  frontend must say so clearly rather than fail quietly.
- Anyone who finds the address can make a Sample Ledger copy on the home server, within
  the cap.
- The server's CORS and the desktop app's CSP must allow the desktop webview's origin
  and the server's origin respectively.
