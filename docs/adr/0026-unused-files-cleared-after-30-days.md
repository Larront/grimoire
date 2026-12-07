# ADR-0026 — Unused files are cleared on their own after 30 days

**Status:** Accepted (not yet built)
**Date:** 2026-12-08

## Context

Images in notes, Scene audio, Scene pictures and map images are copied into a ledger's
hidden media folders (`.grimoire/images/`, `audio/`, `thumbnails/`). Removing an image block
from a note, or a track from a Scene, leaves the file behind. The file can't be deleted with
the block, because the same image can be used by several notes. Nothing cleans these up
today, and the Files tree hides those folders, so a GM can't see them or remove them.

On a [[Local Ledger]] that's harmless clutter. On a [[Cloud Ledger]] the files count toward
the [[Account]]'s storage cap (issue #261). A GM who deletes images to make room finds the
space never comes back. Decided in issue #265 (map _Grimoire on the web_, issue #242).

## Decision

1. **A file nothing uses is an [[Unused File]].** "Used" means a note, map, Scene, Scene
   picture or infobox points at it. Anything in [[Recently Deleted]] counts as using it, so
   restoring a note never brings back a broken image.
2. **The ledger records when each file was first found unused**, and the clock restarts if
   something uses it again. **After 30 days unused it is cleared**, the same span as
   Recently deleted.
3. **Cleared files are never shown to the GM.** On a Cloud Ledger the file is gone for
   good. The server checks once a day. On a Local Ledger it goes to the computer's Recycle
   Bin, so nothing on a GM's own disk vanishes beyond recall. Desktop checks when a ledger
   opens.
4. Until it is cleared, an Unused File counts toward the storage cap.
5. PDFs are out of this: they are visible files in the Files tree, and only the GM deletes
   them.

## Alternatives considered

- **An "Unused files" list in Ledger Management**, cleared only by the GM. It's safer and
  visible, but it hands the GM housekeeping for a problem they didn't make. Most GMs would
  never find it, and the cap would fill anyway.
- **Delete the file with the block.** It's wrong whenever two notes share an image, and it
  breaks Undo in the editor.
- **Leave it.** The cap quietly shrinks as a campaign goes on, with no way to get it back.
- **Cloud Ledgers only.** A Local Ledger has no cap. But the two kinds of ledger are kept
  the same way, and the Recycle Bin makes the desktop version safe.

## Consequences

- Grimoire deletes files the GM never chose to delete. "Used" has to cover every place a
  file can be pointed at. A new feature that refers to a media file must add itself to that
  check, or its files will be cleared under it.
- A note edited outside Grimoire (Obsidian, git) that drops an image link makes that file
  unused too. The Ledger Watcher's re-read keeps the check current on a Local Ledger.
- An Unused File restored by hand from the Recycle Bin is simply found again and used, or
  cleared again 30 days later.
- A Cloud Ledger copied down carries its Unused Files with it. The copy starts their 30
  days afresh.
