# ADR-0027 — Maps are drawn in tiles on every device

**Status:** Accepted (not yet built)
**Date:** 2026-12-08

## Context

A map is shown today as one full-size image. The backend reads the file and returns it
base64-encoded (`get_map_image_data_url`), and Leaflet lays it over the canvas with no
zoom-in limit. Zoomed in close, the browser holds the whole decoded image: width × height ×
4 bytes, so 280 MB for a 10,000 × 7,000 battle map.

On an iPad that's dangerous. Safari gives the whole tab one memory budget, which nobody
publishes. Maps, PDFs and Scene audio share it, and going over it reloads the page without
warning (issue #260). The web edition needs a media URL in place of the data URL anyway.
Decided in issue #266 (map _Grimoire on the web_, issue #242).

## Decision

1. **Every map is drawn from tiles, on every device:** desktop, desktop browser and iPad.
   That means small squares of the image at several sizes, loaded only while they are on
   screen, so memory stays flat at any map size. Pins keep their positions in the original
   image's pixels, so nothing moves.
2. **Tiles are made where the ledger lives:** by the server for a [[Cloud Ledger]], and by
   the desktop app for a [[Local Ledger]]. They're made when a map image is set or replaced,
   and the first time a map opens without them (an existing desktop map after the update, or
   a map just copied up). Meanwhile the map's pane shows _Preparing map…_ with progress, and
   the map can't be used until it's done.
3. **Tiles are a cache, not ledger content.** They live in the ledger's hidden folder, can
   be rebuilt from the image at any time, never travel in a copy between Local and Cloud, and
   don't count toward the storage cap. They're treated like the search index.
4. **A map image over about 250 megapixels (16,000 × 16,000) is refused** when added,
   naming the file and its size, because making tiles opens the whole image once. It's never
   shrunk to fit, since files are stored as they come (issue #265). An existing map over the
   ceiling shows the message with **Replace image…**.
5. **Zooming in stops at 4× the image's own size.**

## Alternatives considered

- **Tiles only in the web edition, or only on iPads.** That would mean two ways to draw a
  map, and desktop would keep shipping the whole file across as base64 text. Consistency
  between the editions was the deciding preference.
- **A smaller copy for zoomed-out views.** It's simpler, but zoomed out is the case Safari
  already handles. Zoomed in, the full image comes back.
- **Refuse or shrink big images.** It breaks the battle maps GMs actually use, and shrinking
  changes their file.

## Consequences

- Both backends need a tiling step and a pyramid format the frontend's tile layer reads.
  Replacing an image throws its tiles away.
- A big map isn't instant on upload or on first open after the update. Making tiles runs on
  the home server for Cloud Ledgers, one map at a time.
- Tiles take roughly a third more space than the image, on disk for Local Ledgers and on the
  server volume for Cloud Ledgers. A Local Ledger synced with Dropbox or git carries them
  unless it ignores the hidden folder.
- PDFs are not tiled. Each page is drawn at no more than about 20 megapixels and 8192 pixels
  on a side, and poster-sized pages go soft at high zoom rather than blank (issue #266).
