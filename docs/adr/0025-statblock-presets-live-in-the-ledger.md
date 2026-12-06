# ADR-0025 — Statblock presets live in the ledger; screen settings stay with the device

**Status:** Accepted (not yet built)
**Date:** 2026-12-07

## Context

A GM with an [[Account]] can open the same [[Cloud Ledger]] from a desktop and an iPad
browser (map _Grimoire on the web_, issue #242). Settings sit in three places today:

- **The device:** theme, density, Reduce Motion and "confirm before renaming links" are
  app-wide prefs. Open tabs, sidebar width and window state are kept by the app's own
  browser storage, and tabs are keyed by the ledger's path.
- **The computer, shared by every ledger:** [[Statblock Preset]]s, one JSON file in the
  app data folder (issue #179).
- **The ledger:** its accent, and the _name_ of the preset `/statblock` stamps by default,
  in `.grimoire/prefs.json`.

ADR-0021 kept the first two on the computer. That breaks the main flow, which is prep on
desktop and play on the iPad. The iPad has no presets, so a Cloud Ledger's default preset
name dangles and `/statblock` silently stamps a blank block.

Safari on iPad also deletes a site's script-writable storage after seven days of Safari
use without visiting it (Home Screen web apps are exempt). The sign-in is an HTTP-only
cookie (ADR-0022) and survives. Anything kept in `localStorage` does not.

## Decision

1. **Statblock presets move into the ledger**, beside its Templates in `.grimoire/`. They
   travel with the ledger, Local or Cloud, and Local ↔ Cloud copies carry them. Whether
   anyone is signed in makes no difference. The two shipped presets stay as code constants.
2. **Migration copies, once per ledger.** The first time an existing ledger opens on a
   desktop after this update, every preset in that computer's app-wide file is copied
   into it. A desktop copy up to the cloud of a Local Ledger that hasn't been migrated yet
   copies them during the copy. Ledgers created after the update start with only the
   shipped presets. An older desktop ignores the ledger's file and keeps using its own.
3. **Copy from another ledger…** in Settings' Statblock presets section is the way to
   bring presets across. You pick one of your ledgers, then pick its presets, all ticked
   by default. Desktop offers its recent Local Ledgers plus, when signed in, the Account's
   Cloud Ledgers. The browser offers the Account's Cloud Ledgers. A taken name never
   overwrites: different text arrives as _Goblin 2_, and identical text is skipped. There
   is no export to a file.
4. **Screen settings and layout stay with the device.** That covers theme, density,
   Reduce Motion, "confirm before renaming links", open tabs, sidebar width and window
   state. Each browser counts as a device. Tabs are keyed by ledger id rather than path.
   Settings' hints for the four screen settings say _"On this device."_
5. **A signed-in browser also keeps its device settings on the server**, attached to that
   device's sign-in. When browser storage comes back empty, they are restored from there.
   This covers Safari's seven-day wipe. Signing out of a device drops its server copy. A
   signed-out visitor's settings live only in the browser.

## Alternatives considered

- **Presets on the Account.** One set everywhere you're signed in. It needs a new server
  store, a merge on first sign-in, and an offline cache for Local Ledgers. It also leaves
  a signed-out desktop with a second, separate set.
- **Presets stay per device.** This is the simplest option, but the iPad starts empty
  and the ledger's default preset dangles.
- **Tabs resumed across devices.** Prep tabs would follow you to the iPad. But desktop's
  two panes would land on an iPad, and a tab closed on one device would come back on the
  other.
- **Presets file export/import.** It would let GMs swap presets, but that is sharing,
  which this map has ruled out of scope.

## Consequences

- A GM starting a second campaign in the same game system sees none of the first one's
  presets until they use _Copy from another ledger…_. This reverses issue #179's "shared
  by every vault".
- Every existing ledger gets the full set of the computer's presets on migration, and the
  copies drift apart afterwards.
- ADR-0021 point 5 no longer lists statblock presets among what stays on the computer.
- Preset files count toward the storage cap like the rest of the ledger. A preset saved on
  one device reaches the others as an ordinary change (ADR-0023), last change wins.
