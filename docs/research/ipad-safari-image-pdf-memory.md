# Research: how large an image and PDF iPad Safari can show before it runs out of memory

Findings for [#260](https://github.com/Larront/grimoire/issues/260), on the map
[Grimoire on the web](https://github.com/Larront/grimoire/issues/242).

Researched 2026-12-07. Current release at that date: Safari 27 on iPadOS 27 (September
2026). WebKit source read on `main` on 2026-12-07. Grimoire's own code read on
`wayfinder/web-edition` (pdfjs-dist 6.0.227, Leaflet 1.9.4). Facts only. What Grimoire
should do about it is a separate decision
([#266](https://github.com/Larront/grimoire/issues/266)).

**How to read the confidence marks**

- **[Spec]**: a W3C/WHATWG specification.
- **[Vendor]**: written by Apple or a WebKit engineer at Apple (commit message, Bugzilla
  comment), or by the PDF.js maintainers.
- **[Source]**: read directly from source code: WebKit on `main` (2026-12-07), or the
  pdfjs-dist and Leaflet builds Grimoire installs. This is what the code does. It has not
  been checked on an iPad.
- **[Compat]**: MDN browser-compat-data. Maintained by the community from testing.
- **[Observed]**: reports from developers. Not confirmed by the vendor, not reproduced here.
- **[Inferred]**: follows from the evidence (often arithmetic) but nobody states it directly.
- **Test**: no source found settles it. Only trying it on a real iPad can.

---

## Summary

- There is **no size cap on an `<img>`**. WebKit on iPad decodes a large image at a
  reduced resolution while it is drawn smaller than its real size, and at full
  resolution once it is drawn at or above its real size. Full resolution costs
  width × height × 4 bytes: a 10,000 × 7,000 map is 280 MB.
- A **`<canvas>` larger than 8192 × 8192 device pixels (67 million) stays blank** on
  current iPadOS, with only a console warning. Before 2024 the limit was 4096 × 4096.
  There is no longer a separate limit on total canvas memory per page.
- **The real ceiling is the tab's memory.** On iPad, Safari's page process has no limit
  of its own. It gets the system's general per-process limit, which depends on the model
  and is not published. Going over it kills the page with no warning to JavaScript.
  Safari reloads the tab, and after repeated kills shows "A problem repeatedly occurred".
  Images, canvases, decoded Scene audio and PDF.js all share this one budget.
- **Grimoire today** shows the map as one full-size `<img>` (from a base64 data URL)
  with no zoom-in limit, and draws each PDF page into a canvas sized
  page × zoom × 2 with no cap. A large-format PDF page goes blank on iPad above about
  150–200% zoom. Grimoire skips the iPad safeguards PDF.js's own viewer applies.
- **The usual ways around it** are image tiles (as map tools do), a smaller copy for the
  zoomed-out view, and for PDFs a pixel cap with CSS zoom beyond it.

---

## 1. What Grimoire does today

### Map viewer

- [Source] The image reaches the page as a **base64 data URL**. The Rust command
  `get_map_image_data_url` (`src-tauri/src/commands/maps.rs`) reads the whole file and
  returns `data:<mime>;base64,…`. `MapPane.svelte` stores that string and hands it to
  `MapCanvas.svelte`.
- [Source] `MapCanvas.svelte` uses Leaflet with `CRS.Simple`. It adds the whole picture
  as **one `L.imageOverlay`**, with bounds `[[0, 0], [image_height, image_width]]` in
  image pixels, then `fitBounds`. Options: `zoomSnap: 0.25`, `minZoom: -3`, and **no
  `maxZoom`**. With no layer setting one either, Leaflet's `getMaxZoom()` returns
  `Infinity` (`node_modules/leaflet/src/map/Map.js`).
- [Source] Leaflet's `ImageOverlay` is a single `<img class="leaflet-image-layer">`. On
  every zoom, `_reset()` sets its CSS `width`/`height` to the image's size at that zoom
  (natural size × 2^zoom) and places it with `translate3d`. While a zoom animates,
  `_animateZoom()` applies a CSS `scale()` transform
  (`node_modules/leaflet/src/layer/ImageOverlay.js`, `src/dom/DomUtil.js`). No canvas,
  no tiles, no smaller copy.
- [Source] There is no size limit when a map is created. `create_map_inner` copies the
  file into the ledger and records its dimensions with `image::image_dimensions`.
- [Source] Only the active tab in each pane is mounted (`PaneContent.svelte` wraps each
  pane in `{#key activeTab.id}`), so a map in a background tab is not held in memory.
- [Inferred] While a map is open, the image exists several times over: the base64 string
  in JavaScript (4/3 of the file size), the encoded bytes WebKit keeps for the `<img>`,
  and the decoded bitmap (section 2). The web edition replaces the data URL with a
  server URL ([desktop-only inventory](../web-edition/desktop-only-inventory.md)), which
  removes the base64 copy.
- [Inferred] On iPad, one image pixel is drawn onto one device pixel at Leaflet zoom −1,
  because iPads have a 2× screen. From zoom −1 inwards, WebKit needs the full-resolution
  decode (section 2). Zoom 0 is one image pixel per CSS pixel.

### PDF pane

- [Source] `PdfPane.svelte` loads the PDF with `pdfjs.getDocument({ url })` and no other
  options. So `maxImageSize` is −1 (no limit), `disableAutoFetch` and `disableStream` are
  false, and `canvasMaxAreaInBytes` is −1 ("guess").
- [Source] Grimoire uses PDF.js's low-level API (`page.render`, `TextLayer`), **not** its
  `PDFViewer` component. None of the viewer's canvas limits apply (section 5).
- [Source] Every page has a `PdfPage.svelte`. An `IntersectionObserver` with
  `rootMargin: "150% 0px"` renders a page while it is within 1.5 viewport-heights above
  or below the screen. When it leaves that band, `clear()` cancels the render, empties
  the text layer and sets the canvas to 0 × 0 to free it. So a band about **four
  viewport-heights tall** is kept rendered.
- [Source] `render()` sizes the canvas at **page size × zoom × `devicePixelRatio`**,
  with no upper limit. Zoom stops are 0.5 to 3.0, and "fit width"/"fit page" can go
  higher on small pages (minimum 0.25, no maximum). A zoom change re-renders every page
  in the band at the new size.
- [Source] `PdfPane` caches each page's text content in `textCache` until the pane
  closes. Find (`Ctrl+F`) fills it for every page.

**Canvas memory per page on a 2× iPad** [Inferred, arithmetic: width × height × 4 bytes]

| Page                       | 100%            | 200%             | 300%                       |
| -------------------------- | --------------- | ---------------- | -------------------------- |
| US Letter (612 × 792 pt)   | 1.9 MP, ≈ 8 MB  | 7.8 MP, ≈ 31 MB  | 17.5 MP, ≈ 70 MB           |
| A1 poster (1684 × 2384 pt) | 16 MP, ≈ 64 MB  | 64 MP, ≈ 257 MB  | 145 MP: **over the limit** |
| A0 poster (2384 × 3370 pt) | 32 MP, ≈ 129 MB | 129 MP: **over** | **over**                   |

The iPad canvas limit is 67.1 MP (section 3). An A1 page goes over it just above
**204%**, an A0 page just above **145%**. A US Letter rulebook stays under it at every
zoom stop. A Letter page at 300% (17.5 MP) would have been over the old 16.8 MP limit of
releases before 2024.

At 300% a Letter page is about 2,400 CSS px tall. On an iPad with a viewport about 1,000
CSS px tall, the four-screen band holds 2 or 3 such pages: roughly **140–210 MB** of
canvas. At 100% it holds about 5 pages, roughly 40 MB. [Inferred]

---

## 2. Images in an `<img>`

**No cap, but a smaller decode while the image is shown small**

- [Source] WebKit has no maximum decoded size for an `<img>`. The old
  `maximumDecodedImageSize` setting was removed in 2014. The commit says that on iOS
  "this setting is less useful given image subsampling support"
  ([5bc901af](https://github.com/WebKit/WebKit/commit/5bc901af4bdf), bug 131057).
- [Source] Image subsampling is **on by default on Apple platforms**
  (`ImageSubsamplingEnabled: PLATFORM(COCOA): true` in
  [Settings.yaml](https://github.com/WebKit/WebKit/blob/main/Source/WebCore/page/Settings.yaml)).
  When an image is drawn, WebKit picks a subsampling level from the drawing scale:
  `ceil(log2(1 / scale))`, where scale is capped at 1. The levels are 1/2, 1/4 and 1/8 of
  the width and height. It stops at the first level whose area is under
  **5 × 1024 × 1024 = 5,242,880 pixels**
  (`BitmapImageDescriptor::maximumSubsamplingLevel` and `subsamplingLevelForScaleFactor`
  in [BitmapImageDescriptor.cpp](https://github.com/WebKit/WebKit/blob/main/Source/WebCore/loader/images/bitmap/BitmapImageDescriptor.cpp);
  the 1/2/4/8 factors are in
  [ImageDecoderCG.cpp](https://github.com/WebKit/WebKit/blob/main/Source/WebCore/platform/graphics/cg/ImageDecoderCG.cpp)).
- [Source] The level is chosen again on every draw. So **zooming in re-decodes at a
  finer level, and at a drawing scale of 1 or more the image is decoded at full
  resolution** (`BitmapImage::drawImage` in
  [BitmapImage.cpp](https://github.com/WebKit/WebKit/blob/main/Source/WebCore/loader/images/bitmap/BitmapImage.cpp)).
  So WebKit does show a smaller version, but only while the image is drawn smaller than
  its real size, not past some fixed size.
- [Vendor, 2026] WebKit also decodes "a large image drawn at a small size asynchronously
  at roughly its displayed size" to save memory (commit
  [9814e35d](https://github.com/WebKit/WebKit/commit/9814e35d8f3d), bug 325301, which
  fixes a bug where that smaller decode was taken as the image's real size).
  `LargeImageAsyncDecodingEnabled` defaults to true
  ([UnifiedWebPreferences.yaml](https://github.com/WebKit/WebKit/blob/main/Source/WTF/Scripts/Preferences/UnifiedWebPreferences.yaml)),
  so a large image can be blank for a moment while it decodes.
- [Vendor, 2023] Said Abou-Hallawa (Apple) put a 30,000 × 23,756 image at about 2.85 GB
  when decoded in full, and noted that subsampling "was already enabled on iOS"
  ([bug 263756](https://bugs.webkit.org/show_bug.cgi?id=263756)).
- [Vendor, 2025] `img.decode()` **skips subsampling**. It decodes at natural size,
  whether or not the image is on screen. Said Abou-Hallawa (Apple) said so in
  [bug 302801](https://bugs.webkit.org/show_bug.cgi?id=302801) and proposed a decode-size
  option ([whatwg/html#11935](https://github.com/whatwg/html/issues/11935)). In the same
  bug, Alexey Proskuryakov (Apple) reproduced the tab being killed when 20 images were
  decoded in parallel on iOS 26. He called it "the process being killed by the system
  because it used too much memory", and put 20 images of 4000 × 4000 (≈ 1.28 GB decoded)
  near the limit. The device was an iPhone 15 Pro, not an iPad.
- [Observed] Older write-ups quote limits of 3–5 megapixels for PNG/GIF and 32 megapixels
  for JPEG on iOS. These came from Apple's retired Safari Web Content Guide (last updated
  2016). Apple's current copy of that page no longer states them, and the 2014 commit
  above removed the code. Treat them as history.

**What different map sizes cost** [Inferred, arithmetic from the code above]

| Map image       | Full decode | Smallest decode (zoomed out) |
| --------------- | ----------- | ---------------------------- |
| 4000 × 3000     | 48 MB       | 1/2 → 12 MB                  |
| 8192 × 8192     | 268 MB      | 1/4 → 17 MB                  |
| 10,000 × 7,000  | 280 MB      | 1/4 → 18 MB                  |
| 16,384 × 16,384 | 1.07 GB     | 1/8 → 17 MB                  |
| 20,000 × 15,000 | 1.2 GB      | 1/8 → 19 MB                  |

So zoomed out, any map costs about 12–19 MB. Zoomed in to one image pixel per device
pixel (Leaflet zoom −1 on iPad), it costs the full figure.

---

## 3. Canvas limits

- [Source] **Largest canvas area on iOS and iPadOS: 8192 × 8192 = 67,108,864 device
  pixels.** On Mac it is 16384 × 16384. Width × height is checked, not each side
  (`CanvasBase::maxCanvasArea` in
  [CanvasBase.cpp](https://github.com/WebKit/WebKit/blob/main/Source/WebCore/html/CanvasBase.cpp)).
- [Source] **Past it, the canvas is blank.** `validateArea()` fails, WebKit logs one
  console warning, "Canvas area exceeds the maximum limit (width \* height > 67108864).",
  and the functions that would create the drawing buffer return null. JavaScript gets no
  exception.
- [Vendor, 2024] The iOS limit was **raised from 4096 × 4096 (16.8 MP)**, because "the
  jetsam limit on iOS has been raised" (commit
  [d1f63c06](https://github.com/WebKit/WebKit/commit/d1f63c061ead), 276145@main, March
  2024, bug 271002). [Inferred] It first shipped in iPadOS 17.5 or 18. Which one is not
  stated. Older releases use 16.8 MP.
- [Observed, 2024] On iOS 17, a PDF.js page zoomed past the old limit "turns white" with
  that console message ([pdf.js#17975](https://github.com/mozilla/pdf.js/issues/17975)).
- [Vendor, 2023] **There is no longer a limit on total canvas memory per page.** It used
  to be ramSize ÷ 4 on iOS ("224MB on 2GB devices", commit
  [ce613a73](https://github.com/WebKit/WebKit/commit/ce613a7341c7), 2018), and past it
  `getContext` failed with "Total canvas memory use exceeds the maximum limit". It was
  removed in June 2023 (commit
  [6bd11f37](https://github.com/WebKit/WebKit/commit/6bd11f3792f0), 265628@main,
  bug 195325). The commit says canvases now follow "the same memory restrictions as all
  other Web features" and warns "This might mean more pages crash (jetsam) than break."
  [Inferred] It first shipped in iPadOS 17 or a 17.x update.
- [Vendor, 2018] Painting a large canvas can need "several other temporary canvas sized
  buffers" (commit ce613a73), so the peak while drawing is higher than the canvas alone.
- [Vendor, 2022] Canvas drawing happens in WebKit's separate GPU process, but its memory
  is charged back to the page's process (`IOSurface::setOwnershipIdentity`, commit
  [dd9e3f5d](https://github.com/WebKit/WebKit/commit/dd9e3f5d4a8c), Kimmo Kinnunen,
  Apple). So canvases count against the same budget as everything else.

---

## 4. Memory per tab

- [Source] **On iPad, Safari's page process has no memory limit of its own.** WebKit's
  `MemoryFootprintMonitor` says: "Desktop class devices (e.g. iPads) don't impose a
  per-process jetsam limit on WebContent". On iPad it falls back to the system's general
  per-process limit, `kern.max_task_pmem`, which it reads with `sysctlbyname`. It also
  warns that "the task limit on low-RAM iPads may not be large enough" to look unlimited
  ([MemoryFootprintMonitor.cpp](https://github.com/WebKit/WebKit/blob/main/Source/WebKit/UIProcess/MemoryFootprintMonitor.cpp);
  commit [472401fb](https://github.com/WebKit/WebKit/commit/472401fb42ab), October 2026).
  `deviceClassIsDesktop()` is true for iPad and Mac
  ([Device.cpp](https://github.com/WebKit/WebKit/blob/main/Source/WebCore/PAL/pal/system/ios/Device.cpp)).
- [Source] For comparison, on iPhone "the jetsam limit can be 1.5GB (soft), 2GB (hard),
  or global Mach task limit based on device" (same file).
- [Vendor] **Apple does not publish `kern.max_task_pmem` for any iPad.** It grows with the
  device's RAM, but the figure for each model is not documented. A page cannot read it:
  "there is not really a way to know from JS"
  ([bug 227636](https://bugs.webkit.org/show_bug.cgi?id=227636), 2021, Apple). [Compat]
  Safari has neither `performance.memory` nor `performance.measureUserAgentSpecificMemory()`
  ([MDN BCD Performance](https://github.com/mdn/browser-compat-data/blob/main/api/Performance.json)).
- [Vendor] Data points: a tab killed at "over 1.5GB" while decoding audio (bug 227636,
  2021), and about 1.28 GB of images "near the memory limit" on an iPhone 15 Pro
  (bug 302801, 2025). Neither was measured on a current iPad.
- [Vendor, 2026] WebKit added a monitor in Safari's main process that checks each page's
  memory every 30 seconds and enforces these limits per page, including on iOS (commit
  [8009ddd2](https://github.com/WebKit/WebKit/commit/8009ddd21582), September 2026). It is
  on `main`. Whether it is in a shipped iPadOS 27 release is not stated.
- [Vendor, Observed] **What happens past the limit:** iPadOS kills the page's process. The
  page gets no warning first: no event, no error, and for WebGL no `webglcontextlost`.
  Safari reloads the tab. If it keeps happening, Safari shows "A problem repeatedly
  occurred on …" ([bug 300782](https://bugs.webkit.org/show_bug.cgi?id=300782), iOS 18,
  still open; Apple Community threads going back years).
- [Inferred] **Everything in the tab shares this one budget**: the decoded map, PDF
  canvases, the PDF.js worker (a Web Worker is a thread in the same page process), the
  JavaScript heap, and decoded Scene audio. The audio research put a decoded 10-minute
  stereo loop at about 230 MB
  ([#244](https://github.com/Larront/grimoire/issues/244),
  [findings](https://github.com/Larront/grimoire/blob/research/ipad-safari-scene-audio/docs/research/ipad-safari-scene-audio.md)).
  For example: two such loops (460 MB) plus a 10,000 × 7,000 map zoomed in (280 MB) plus
  a PDF at 300% (up to 210 MB of canvas) comes to about 950 MB before JavaScript, fonts
  or the PDF file itself.

---

## 5. PDF.js on iPad

**What PDF.js's own viewer does on iPad** (not used by Grimoire)

- [Source] PDF.js's viewer detects iPad and iPhone (including iPads that report
  "MacIntel" with touch) and lowers `maxCanvasPixels` from 2^25 (33.5 MP) to
  **5,242,880** (5 MP) (`web/app_options.js` in pdfjs-dist 6.0.227,
  `node_modules/pdfjs-dist/web/pdf_viewer.mjs`).
- [Source] Past that cap, `OutputScale.limitCanvas` lowers the canvas resolution and the
  page is stretched with CSS. With `enableDetailCanvas` (on by default) it also renders a
  sharp canvas for just the visible part of a zoomed page. `maxCanvasDim` defaults to 32767. `capCanvasAreaFactor` (default 200) also caps a canvas at the screen's area
  plus 200% (`build/pdf.mjs`, `web/pdf_viewer.mjs`).
- [Vendor] The detail canvas was added in
  [pdf.js#19128](https://github.com/mozilla/pdf.js/pull/19128) (February 2025) and the
  screen-area cap in [pdf.js#19755](https://github.com/mozilla/pdf.js/pull/19755) (May
  2025). Forced CSS-only zoom (`maxCanvasPixels = 0`) was removed in
  [pdf.js#22468](https://github.com/mozilla/pdf.js/pull/22468) (November 2026).
- [Source] The viewer keeps at most 10 rendered pages (`DEFAULT_CACHE_SIZE = 10`, raised to
  2 × visible pages + 1 when needed, `PDFPageViewBuffer`).
- [Vendor, 2023] A maintainer's answer to iPhone users who lose rendering when they zoom
  into large-format pages: setting `maxCanvasPixels` is "the correct/intended solution"
  ([pdf.js#17170](https://github.com/mozilla/pdf.js/issues/17170)).

**Document-level settings that affect memory** (`getDocument` options, pdfjs-dist
6.0.227, `types/src/display/api.d.ts`)

- [Source] `maxImageSize`: images inside the PDF larger than this many pixels "will not be
  rendered". Default −1, no limit. This matters for scanned rulebooks and maps embedded
  in PDFs.
- [Source] `canvasMaxAreaInBytes`: tells the worker when to shrink an embedded image.
  Default −1, which makes it guess the maximum by creating test `OffscreenCanvas`es
  (`_guessMax`).
- [Source] `disableAutoFetch` and `disableStream`: by default PDF.js keeps fetching the
  rest of the file "even if it isn't needed to display the current page". Turning off
  both, with a server that answers range requests, keeps only the needed parts in memory.
- [Source] `page.cleanup()` frees a page's resources in the worker. Grimoire calls it only
  when a page component is destroyed, which happens when the PDF is closed.

**Known iPad problems**

- [Observed] Pages going white when zoomed past the canvas limit on iOS
  ([pdf.js#17975](https://github.com/mozilla/pdf.js/issues/17975), iOS 17;
  [pdf.js#17170](https://github.com/mozilla/pdf.js/issues/17170), iOS 17.0.3).
- [Observed] Older reports of Safari running out of memory when scrolling quickly
  through large PDFs ([pdf.js#5342](https://github.com/mozilla/pdf.js/issues/5342), 2014)
  and of large scanned PDFs not loading on iPad
  ([pdf.js#4337](https://github.com/mozilla/pdf.js/issues/4337), 2014). Both are old.
  No current open PDF.js issue about iPad memory turned up.

---

## 6. Common ways around it

**Image tiles (what map tools do)**

- [Vendor] The image is cut ahead of time into small tiles (usually 256 × 256) at several
  zoom levels, each half the size of the one above. libvips `dzsave` writes such a
  pyramid in DeepZoom, Google or IIIF layout, to a folder or a zip
  ([libvips dzsave](https://www.libvips.org/API/current/method.Image.dzsave.html)).
  Leaflet shows it with `L.tileLayer` on `CRS.Simple`, and OpenSeadragon is a
  viewer built for DeepZoom pyramids.
- [Inferred] **What it saves:** the page only decodes the tiles on screen at the current
  zoom, so memory stays near a few screens' worth of pixels at any map size or zoom.
- [Inferred] **What it costs:** a processing step on upload (on the server for the web
  edition). Storage is about 4/3 of the full image, because each level is a quarter of
  the one above. A 16,384² map makes about 5,500 tiles of 256 px. The map changes from
  one `imageOverlay` to a tile layer. Pin positions are image-pixel coordinates, so they
  can stay as they are if the tile layer uses the same bounds. Each map becomes many
  files to upload, sync and cache.

**Serving a smaller copy**

- [Inferred] The server keeps the original and also makes, for example, a 4096-pixel
  copy. The viewer shows the copy, or switches to the original only past some zoom. This
  is one extra file per map and a small change to the viewer. It still decodes the
  original in full when zoomed in past the switch, so it limits the cost when zoomed out
  but not when zoomed in.
- [Compat] Making the copy on the iPad is possible: `createImageBitmap` with
  `resizeWidth`/`resizeHeight`/`resizeQuality` works from Safari 15
  ([MDN BCD createImageBitmap](https://github.com/mdn/browser-compat-data/blob/main/api/_globals/createImageBitmap.json)).
  [Inferred] But the original must be decoded first, which is the memory peak the copy
  was meant to avoid.
- [Inferred] Capping the map's zoom (Leaflet `maxZoom`) at the zoom where one image pixel
  meets one device pixel stops zooming from making the image sharper. On its own it does
  not lower the full-decode cost, because full resolution is already reached at that zoom.

**For PDFs**

- [Source] Cap each canvas's pixels (PDF.js's viewer uses 5,242,880 on iOS) and stretch
  with CSS past the cap, optionally with a detail canvas for the visible part. Or use
  PDF.js's `PDFViewer`, which does both and limits rendered pages to 10 (section 5).
- [Inferred] Shrink the render band (`rootMargin`), so fewer canvases are kept.
- [Source] Set `maxImageSize`, and `disableAutoFetch` + `disableStream` with range
  requests, so huge embedded images and the whole file are not held.

---

## 7. What only a device test can settle

1. **The real memory limit per iPad model** (`kern.max_task_pmem`). Apple doesn't publish
   it and JavaScript can't read it. Measure on the oldest and smallest-RAM iPad the web
   edition must support, plus one recent model: load ever larger maps until the tab
   reloads.
2. **Whether a Leaflet map's `<img>` gets the small decode.** The image sits in a
   composited layer (`translate3d`) and is scaled with CSS transforms while zooming. That
   the drawing scale WebKit sees there gives the subsampled decode described in
   section 2 is read from the code. Check memory use at fit view and at zoom −1 with a
   large map (Safari Web Inspector on a Mac, Timelines › Memory).
3. **Whether WebKit decodes the whole image or only the visible part** when zoomed in on
   a very large map, and whether it keeps the full decode after zooming back out.
4. **Whether the canvas limit is really 67 MP on every iPad on iPadOS 27**, and what PDF.js's
   `page.render` does on an oversized canvas (blank page, rejected promise, or a hang).
5. **How much a page process can hold before being killed when Scene audio, a map and a
   PDF are open together**, and whether closing a pane gives the memory back quickly
   (the audio research found decoded memory freed about a minute late).
6. **Whether the per-page memory monitor (section 4) is in a shipped iPadOS 27 release**,
   and whether it changes the limit on iPad.
7. **Home Screen web app vs Safari tab**: whether a web app opened from the Home Screen
   gets the same limit.

---

## Sources

**Grimoire** (branch `wayfinder/web-edition`)

- `src/lib/components/map/MapCanvas.svelte`, `src/lib/components/panes/MapPane.svelte`,
  `src-tauri/src/commands/maps.rs` (`get_map_image_data_url`, `create_map_inner`)
- `src/lib/components/panes/PdfPane.svelte`, `src/lib/components/panes/PdfPage.svelte`
- `src/lib/components/PaneContent.svelte`
- `docs/web-edition/desktop-only-inventory.md`
- `node_modules/leaflet` 1.9.4: `src/layer/ImageOverlay.js`, `src/dom/DomUtil.js`,
  `src/map/Map.js`
- `node_modules/pdfjs-dist` 6.0.227: `build/pdf.mjs`, `build/pdf.worker.mjs`,
  `web/pdf_viewer.mjs`, `types/src/display/api.d.ts`

**WebKit source** (read on `main`, 2026-12-07)

- [Source/WebCore/html/CanvasBase.cpp](https://github.com/WebKit/WebKit/blob/main/Source/WebCore/html/CanvasBase.cpp): `maxCanvasArea`, `validateArea`
- [Source/WebCore/loader/images/bitmap/BitmapImageDescriptor.cpp](https://github.com/WebKit/WebKit/blob/main/Source/WebCore/loader/images/bitmap/BitmapImageDescriptor.cpp): subsampling levels
- [Source/WebCore/loader/images/bitmap/BitmapImage.cpp](https://github.com/WebKit/WebKit/blob/main/Source/WebCore/loader/images/bitmap/BitmapImage.cpp): `drawImage`
- [Source/WebCore/platform/graphics/cg/ImageDecoderCG.cpp](https://github.com/WebKit/WebKit/blob/main/Source/WebCore/platform/graphics/cg/ImageDecoderCG.cpp): subsample factors
- [Source/WebCore/page/Settings.yaml](https://github.com/WebKit/WebKit/blob/main/Source/WebCore/page/Settings.yaml): `ImageSubsamplingEnabled`
- [Source/WTF/Scripts/Preferences/UnifiedWebPreferences.yaml](https://github.com/WebKit/WebKit/blob/main/Source/WTF/Scripts/Preferences/UnifiedWebPreferences.yaml): `LargeImageAsyncDecodingEnabled`
- [Source/WebKit/UIProcess/MemoryFootprintMonitor.cpp](https://github.com/WebKit/WebKit/blob/main/Source/WebKit/UIProcess/MemoryFootprintMonitor.cpp): per-page limits on iOS and iPad
- [Source/WebCore/PAL/pal/system/ios/Device.cpp](https://github.com/WebKit/WebKit/blob/main/Source/WebCore/PAL/pal/system/ios/Device.cpp): `deviceClassIsDesktop`

**WebKit commits and bugs**

- [d1f63c06](https://github.com/WebKit/WebKit/commit/d1f63c061ead): iOS canvas limit raised to 8192 × 8192 (bug 271002, 2024)
- [6bd11f37](https://github.com/WebKit/WebKit/commit/6bd11f3792f0): total canvas memory limit removed (bug 195325, 2023)
- [ce613a73](https://github.com/WebKit/WebKit/commit/ce613a7341c7): earlier iOS canvas memory limit (bug 187279, 2018)
- [dd9e3f5d](https://github.com/WebKit/WebKit/commit/dd9e3f5d4a8c): GPU process memory charged to the page (bug 241509, 2022)
- [5bc901af](https://github.com/WebKit/WebKit/commit/5bc901af4bdf): `maximumDecodedImageSize` removed (bug 131057, 2014)
- [9814e35d](https://github.com/WebKit/WebKit/commit/9814e35d8f3d): decode at display size for large images (bug 325301, 2026)
- [8009ddd2](https://github.com/WebKit/WebKit/commit/8009ddd21582) and [472401fb](https://github.com/WebKit/WebKit/commit/472401fb42ab): per-page memory monitor on iOS and iPad (2026)
- [Bug 263756](https://bugs.webkit.org/show_bug.cgi?id=263756): subsampling on iOS, cost of very large images
- [Bug 302801](https://bugs.webkit.org/show_bug.cgi?id=302801): `img.decode()` skips subsampling; tab killed by parallel decodes
- [Bug 227636](https://bugs.webkit.org/show_bug.cgi?id=227636): no way to know the limit from JavaScript
- [Bug 300782](https://bugs.webkit.org/show_bug.cgi?id=300782): reload loop and "A problem repeatedly occurred"
- [whatwg/html#11935](https://github.com/whatwg/html/issues/11935): proposed decode size for `decode()`

**PDF.js**

- [#17975](https://github.com/mozilla/pdf.js/issues/17975), [#17170](https://github.com/mozilla/pdf.js/issues/17170), [#5342](https://github.com/mozilla/pdf.js/issues/5342), [#4337](https://github.com/mozilla/pdf.js/issues/4337): iOS reports
- [#19128](https://github.com/mozilla/pdf.js/pull/19128), [#19755](https://github.com/mozilla/pdf.js/pull/19755), [#22468](https://github.com/mozilla/pdf.js/pull/22468): detail canvas, screen-area cap, CSS-only zoom removed

**Compat data and tools**

- [MDN BCD createImageBitmap](https://github.com/mdn/browser-compat-data/blob/main/api/_globals/createImageBitmap.json)
- [MDN BCD Performance](https://github.com/mdn/browser-compat-data/blob/main/api/Performance.json)
- [libvips dzsave](https://www.libvips.org/API/current/method.Image.dzsave.html)

**Earlier Grimoire research**

- [What iPad Safari allows for Scene audio](https://github.com/Larront/grimoire/blob/research/ipad-safari-scene-audio/docs/research/ipad-safari-scene-audio.md) ([#244](https://github.com/Larront/grimoire/issues/244))
