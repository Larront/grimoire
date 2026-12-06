# ADR-0023 — The server tells a Cloud Ledger's other devices what changed; a stale save is refused

**Status:** Accepted (not yet built)
**Date:** 2026-12-07

## Context

One GM can have the same Cloud Ledger open on several devices at once: desktop at home,
an iPad at the table, two browser tabs. The settled premise (map _Grimoire on the web_,
issue #242) is that an edit on one appears live on the others, and that two devices
editing the same note meet the way an outside edit meets an open note today: the
[[Conflict Banner]] (ADR-0013). There are no shared cursors.

On a Local Ledger the [[Ledger Watcher]] finds changes by watching `.md` files, and
recognises the app's own writes by content hash. ADR-0021 runs no watcher on the server,
because nothing else edits those folders, and sends the Ledger Event Contract's events
over one WebSocket per open Cloud Ledger. Two gaps remain:

- **Only notes and the Files tree are live today.** Maps, pins, annotations, Scenes and
  slots, Quick Notes, tags, pin categories and PDF Scene-links live in SQLite, which no
  outside tool can touch, so nothing on the frontend listens for changes to them.
- **An event can arrive late.** A device can save over a note another device changed a
  moment ago, before the event saying so reaches it. On disk, the watcher's hash check
  would catch this. Over the network, nothing would.

The server is a home machine behind a Cloudflare Tunnel (issue #246), so outages and
restarts will happen mid-session.

## Decision

1. **The server announces every change.** After any ledger-work command succeeds, the
   server sends an event to every other connection holding that ledger. The event names
   what the command touched, either a note path or an area: tree, maps, pins, Scenes,
   Quick Notes, tags, pin categories, Scene-links. The receiving device refetches that
   part, as it does for today's watcher events. The Ledger Event Contract grows to cover
   the areas that aren't notes. Each command declares what it touches in the one command
   list ADR-0021 generates both shells from, so a new command can't forget to announce
   itself. Every event carries the connection id it came from, and a connection ignores
   its own. That replaces echo suppression by hash on the server.
2. **Each note save names the version it was edited from.** A content save sends the
   hash of the text its buffer was loaded from. If the file on the server no longer has
   that hash, the save is refused with an `ERR_NOTE_CHANGED` code. The device then shows
   the Conflict Banner, exactly as if the event had arrived first. *Keep mine* saves
   against the new hash.
3. **Notes keep today's rules.** A clean buffer reloads silently, and a dirty one shows
   the Conflict Banner with its heading saying _Changed on another device_ and its
   buttons unchanged. A note deleted while open shows the deleted variant. A rename or
   move on one device is followed silently on the others, and no
   [[External-Move Backlink Prompt]] is raised, because the rename dialog already asked
   about links on the device where it happened.
4. **Everything that isn't a note is last-change-wins, silently.** If an open map or
   Scene, or a pin or annotation in the Details Pane, is deleted on another device, its
   tab or panel closes with a notice saying so. A Scene playing when it is deleted stops.
   Playback itself is per device: play and stop never travel, but slot settings do, and a
   playing Scene picks them up as it does when edited locally.
5. **Reconnecting reloads everything.** There is no event log or sequence number. When a
   device's WebSocket reconnects, it refetches the whole ledger as it does on
   `ledger:rebuilt`, and checks each open note's hash against the server's.
6. **When the server can't be reached:**
   - Quiet retries for a few seconds, then a bar: _Can't reach the Grimoire server.
     Trying again…_
   - [[Held Typing]]: typing in the open note and the Quick Notes Dialog is kept in the
     browser's own storage and saved on reconnect, through the check in point 2.
   - Every other command is refused with the bar's message. Nothing is greyed out in
     advance.
   - What is loaded stays readable, and playing Scenes keep playing, since their audio
     is decoded into memory.
   - Leaving the page or closing the window warns while any Held Typing remains.
7. **Signed out while open** (*Sign out of other devices*, the owner signing an account
   out everywhere, or removing it): the device closes the ledger to the sign-in form with
   _You were signed out on this device_, and deletes its Held Typing.

## Rejected

- **A watcher on the server.** Every write already passes through the server's own
  commands, so it knows what changed without looking at the disk.
- **An event log replayed on reconnect.** It would mean storing and ordering events per
  ledger, to save one full refetch that the app already knows how to do.
- **Trusting events alone for note clashes.** A late event lets a save silently
  overwrite the other device's edit, which is the bug ADR-0013 exists to prevent.
- **A conflict prompt for things that aren't notes.** They are short fields edited by one
  person, where a prompt costs more than an occasional lost change.
- **Greying out ledger-changing controls while offline.** It touches every surface in
  the app, for the same result as one clear refusal.
- **Mirroring playback between devices.** Playing is not an edit, and a remote control
  is a separate feature.

## Consequences

- Every command in the shared list carries a declaration of what it touches, and the
  frontend's non-note stores (maps, Scenes, Quick Notes, tags, pin categories, Scene-links)
  gain refetch listeners they never needed on a Local Ledger.
- Content save takes a base hash on both transports. On a Local Ledger the field is
  unused, as the watcher already covers that case.
- The [[Save-Status Machine]] and the editor's save path need an "offline, held" state
  distinct from "failed".
- A long outage is survivable for typing but not for anything else, which matches the
  online-only premise.
