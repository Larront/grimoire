# ADR-0020 — One layout on every device; its parts follow the finger or the mouse

**Status:** Accepted (not yet built)
**Date:** 2026-12-04

## Context

The web edition puts Grimoire on iPads, from the iPad mini (744 × 1133) to the 13″
models, and in desktop browsers, beside the desktop app. Today's layout assumes a mouse:
controls revealed on hover, right-click menus, drag in the Files tree, small rows.

A throwaway prototype (branch `wayfinder/web-edition`, `/prototype/ipad` and
`/prototype/ipad/devices`) put three layouts side by side at each device's real page size:

- **A — Desktop, made touchable.** Today's layout, with its parts resized for a finger.
- **B — One thing at a time.** Shaped like an iPad app: one page, a back button, Details
  and scenes as sheets, the playing scene as a bar along the bottom.
- **C — The table dock.** A column of scenes and pinned notes, always on screen.

## Decision

The owner chose **A**.

1. **One layout everywhere.** The desktop app, a desktop browser, an iPad and a phone all
   run today's layout. There is no iPad-only layout to keep at parity.
2. **The parts follow the input, not the screen or the runtime.** With a finger: 44 px
   targets, a visible ⋯ wherever hover reveals controls today, long-press for the menu a
   right-click raises, long-press then drag to move in the Files tree. With a mouse:
   today's sizes, hover and right-click, whether in the app or a browser. Decided by the
   `pointer: coarse` media query, live. When in doubt, size for touch: it still works with a
   trackpad, while mouse sizing under a finger does not.
3. **Screen size arranges the layout, as it does now.** The sidebar docks at ≥ 1024 px and is
   a sheet below; the Details Pane docks or floats per ADR-0006. A **phone** is a screen
   whose short side is under 600 px, so an iPad mini in portrait stays an iPad. On a phone:
   one pane, no split, the sidebar and Details as sheets, menus as a sheet from the bottom.
4. **Maps** keep Leaflet's pinch and pan. A pin is placed with the Place-pin tool then a
   tap, or by long-pressing empty map; pins stay locked until Move, as on desktop, so a pan
   that starts on a pin never drags it.
5. **Typing with the on-screen keyboard up:** a formatting bar rides on top of the keyboard
   (bold, italic, heading, list, link, block menu, undo, Done), placed from the visual
   viewport; floating chrome near the bottom steps aside while the keyboard is up.
6. **Live play** is as on desktop: favourite scenes in the sidebar and the mini player in
   its footer, at touch size.

## Rejected

- **B** would mean either showing it on computers too, losing tabs and side-by-side panes so
  the same ledger looks different in a browser than in the app, or building and keeping two
  layouts in step for good. Its bottom now-playing bar and swipe-back could still be added
  for touch later; neither is part of this decision.
- **C**, and its "pinned for tonight" list: a third layout built around one posture, against
  "the interface has no mode".

## Consequences

- Browsers keep some of the app's shortcuts for themselves (Ctrl/Cmd+W, Ctrl/Cmd+N,
  Ctrl/Cmd+Shift+N, Ctrl+Tab, Ctrl/Cmd+1–9), so the web edition needs other keys for those.
- How long-press and the map feel under a real finger is still to be checked on a device.
- Every touch-sized part is a second size of an existing part, not a second component.
