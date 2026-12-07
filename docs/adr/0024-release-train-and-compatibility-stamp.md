# ADR-0024 — One release ships the server too; a Compatibility Stamp decides who can talk

**Status:** Accepted (not yet built)
**Date:** 2026-12-07

## Context

Every release ships the desktop app and the web edition together under one version
(map _Grimoire on the web_, issue #242). They don't reach people together, though.
Desktop GMs update when they accept the updater, which offers a release once it is
**published** on GitHub. The server updates when the owner pulls a new image in Dockge,
by hand, with no deploys from CI (issue #246). So a desktop app and the server will
sometimes run different versions.

ADR-0021 makes one image carry the web frontend and the API, so a browser is always on the
server's version, except for a tab that was loaded before a deploy. ADR-0023 makes a
restart look like an outage to every open device, which holds typing and reconnects.
ADR-0017 refuses to open notes in a format the app doesn't know, because an old editor
silently drops content it doesn't recognise and autosaves the loss.

## Decision

1. **The release workflow builds the server image.** Pushing a `v*` tag builds the
   desktop installers as today and also one Linux image holding the server and the built
   web frontend. That image is pushed to GitHub's container registry as `:<version>` and
   `:latest`. A failed image build fails the release the same way a failed installer
   does.
2. **Server first, then publish.** The owner's release checklist (to be added to
   `docs/agents/git-workflow.md` when this is built) is: push the tag, wait for CI, pull the
   new image in Dockge, and only then publish the draft release. That way a desktop app is
   never newer than the server for more than a few minutes.
3. **Compatibility is a stamp, not a version number.** Every build carries a
   [[Compatibility Stamp]], a fingerprint computed at build time from the generated
   command bindings, the Ledger Event Contract and the note format version. The desktop
   app and the browser send it with every request and with the WebSocket handshake. The
   server serves a matching stamp whatever the version numbers say, and refuses a
   mismatch with `ERR_CLIENT_OLDER` or `ERR_CLIENT_NEWER`, judged by the version that
   comes with the stamp. A bug-fix release therefore forces nobody to update. Because the
   stamp is computed, nobody can forget to bump it.
4. **What a GM sees on a mismatch:**
   - **Desktop older:** opening a Cloud Ledger shows _Grimoire's server has been updated.
     Update this app to open Cloud Ledgers_, with **Update & restart** (the existing
     updater). An open Cloud Ledger closes to the Splash with the same message when the
     server comes back. Local Ledgers are unaffected, and Cloud Ledgers stay in the
     recent list.
   - **Desktop newer:** _This app is newer than the Grimoire server. Cloud Ledgers will
     open again once the server is updated._ There is no way through.
   - **Browser tab older:** it reloads itself after _Grimoire was updated — reloading…_.
   - **Compatible but older**, in a browser tab: a toast like desktop's update toast,
     _A new version of Grimoire is ready_, with **Reload**.
   - In every case, [[Held Typing]] stays on the device and is saved by the updated app.
5. **A restart says so.** Before it shuts down, the server tells every open connection it
   is updating. The ADR-0023 bar then reads _Grimoire is being updated — back in a moment_
   instead of _Can't reach the Grimoire server_, and otherwise behaves the same.
6. **Held Typing records its note format.** If the ledger has moved to a newer format by
   the time the typing is saved, the core runs the pending note migrations on that text
   first, using the same function the ledger-wide migration uses. The GM consented when
   the ledger was migrated.
7. **Migrations run when a ledger opens, never at deploy.** Database migrations run
   silently the first time each Cloud Ledger opens after a deploy, as on desktop. The
   server's own accounts database migrates at startup. A note-format change follows
   ADR-0017. The **first device to open** the ledger, whichever it is, gets the consent
   prompt. Accepting migrates the ledger for every device. Declining opens nothing on
   that device, and the next device to open it is asked again. The owner never migrates a
   friend's notes, because the consent is the GM's.
8. **The migration backup is downloadable.** On a Cloud Ledger, ADR-0017's backup and
   report stay in the ledger's `.grimoire/` on the server. The "migration done" message
   offers **Download the backup (.zip)** with the original copies and the report. The same
   link stays in Settings → Ledger Management until the next migration replaces the
   backup, beside **Delete the backup**. It counts toward the storage cap like the rest
   of the ledger, but is never refused for lack of room, so a GM can always open their
   ledger (_What a GM sees as their Cloud Ledgers near and reach the storage cap_, #261).
9. **Browser caching:** the page is served "always revalidate", and its hashed code files
   are cached forever. The Compatibility Stamp catches any tab that is still stale.
10. **No preview server.** The owner tests `next` against a server container on their own
    machine. Friends only ever get releases.

## Rejected

- **Matching on the version number.** Every patch release would lock every desktop out of
  its Cloud Ledgers until it updates. Between deploying and publishing, desktop would be
  told to update with no update yet on offer.
- **A hand-bumped protocol number.** A release that changes the note format but forgets
  the bump lets an old editor load new notes and autosave away what it can't read. That
  is ADR-0017's lethal case, reached through a missed edit.
- **A compatibility window (serve N−1 as well).** It needs the server to keep old command
  shapes alive and to know which are safe. That is real code for one friend's
  inconvenience that lasts a minute.
- **Deploying from CI, or a watcher such as Watchtower pulling `:latest`.** Updates are
  manual (issue #246). An automatic restart can also land in the middle of a friend's
  session at the table.
- **Migrating every Cloud Ledger's notes at deploy.** It would rewrite a GM's notes
  without their consent.
- **A staging server for `next`.** Both editions have the one server built in, so it
  would also need a second family of desktop builds.

## Consequences

- Any release that changes a command, an event or the note format makes every older
  desktop update before it can open a Cloud Ledger. Releases that change none of these
  don't.
- The owner's release has a manual step between CI and publishing. If it is skipped,
  updated desktops see the "newer than the server" message until the server catches up.
- Rolling the server back to an older image is safe only if no migration has run since.
  Otherwise the older server refuses the newer ledgers (ADR-0017's "ahead" rule), and the
  real undo is restoring from backups (_How friends' Cloud Ledgers are backed up_,
  issue #255).
- Settings → About shows both the app's version and the server's.
