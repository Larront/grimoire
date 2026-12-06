# Research: what iPad Safari lets a page take in from Files, Photos and other apps

Findings for [#259](https://github.com/Larront/grimoire/issues/259), on the map
[Grimoire on the web](https://github.com/Larront/grimoire/issues/242).

Researched 2026-12-07. Current release at that date: iPadOS 27 with Safari 27 (the
latest WebKit release notes are for Safari 27.2, published 2026-10-26). WebKit source
was read on `main` on 2026-12-07. Facts only. What Grimoire should do with them is a
separate decision ([#265](https://github.com/Larront/grimoire/issues/265)).

**How to read the confidence marks**

- **[Spec]**: a W3C/WICG/WHATWG specification.
- **[Vendor]**: written by Apple: Apple Support guides, WebKit blog posts and release
  notes, or a WebKit commit message or bug comment by a WebKit engineer.
- **[Source]**: read directly from WebKit's source code on `main` on 2026-12-07. This is
  what the code does. It has not been checked on a device. Safari's own app code is
  closed, and in a few places Safari could override what WebKit does by default.
- **[Compat]**: MDN browser-compat-data or caniuse. Maintained by the community from testing.
- **[Observed]**: reports from developers. Not confirmed by Apple, not reproduced here.
- **[Inferred]**: follows from the evidence but nobody states it directly.
- **Test**: no source found settles it. Only trying it on a real iPad can.

---

## Short answer

| Question                         | Answer                                                                                                                                                                                                        |
| -------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Where can the file picker reach? | Photo Library, the camera, and the Files app (iCloud Drive, On My iPad, and other locations shown in Files). Which of the three are offered depends on `accept`. [Source]                                     |
| Several files at once?           | Yes, with `multiple`, from both Photos and Files. [Source]                                                                                                                                                    |
| A whole folder?                  | Yes, since iPadOS 18.4, with `webkitdirectory`. Files only. [Vendor]                                                                                                                                          |
| HEIC from Photos                 | Arrives as **JPEG**, whatever `accept` says. Videos arrive re-encoded as H.264. [Source, Vendor]                                                                                                              |
| HEIC from Files                  | Arrives as HEIC, unchanged, if `accept` lets the file be chosen. [Source]                                                                                                                                     |
| Live Photos                      | Probably the still image only. **Test.**                                                                                                                                                                      |
| Audio files                      | `accept="audio/*"` is broken: WebKit treats it as "video". Listing the exact types or extensions works. [Source; bug open since 2022]                                                                         |
| Type or size limits              | WebKit sets none. Each picked file is copied into a temporary folder before the page sees it. [Source]                                                                                                        |
| iCloud files not downloaded yet  | The system picker imports a copy, so the file should be fetched first. [Inferred] Older reports of failures. **Test.**                                                                                        |
| Drag and drop from other apps    | Yes. Dropped files reach the page as `DataTransfer.files`, folders included. [Vendor] Same in every window arrangement as far as anyone documents. **Test.**                                                  |
| Paste an image                   | Yes, in a `paste` event, as a PNG file. The async `navigator.clipboard.read()` also works, behind a Paste button the user must tap. [Vendor]                                                                  |
| Saving out                       | A download goes to the Downloads folder (iCloud Drive by default; the user can change it). The share sheet's **Save to Files** lets the user choose a folder. There is no "Save as…" dialog. [Vendor, Compat] |
| Installed to the Home Screen     | Picking, dropping and pasting work the same way. [Inferred] **Downloads have been broken there for years** (silent failure or a screen with no way back). **Test** on iPadOS 27.                              |

---

## 1. The file picker (`<input type="file">`)

On iPad, tapping a file input shows a small menu, or goes straight to one picker. It
comes from WebKit's `WKFileUploadPanel`
([WKFileUploadPanel.mm](https://github.com/WebKit/WebKit/blob/main/Source/WebKit/UIProcess/ios/forms/WKFileUploadPanel.mm)).

### What the menu offers

- [Source] The menu has up to three items: **Photo Library**, **Take Photo** / **Take
  Video** / **Take Photo or Video** (only on a device with a camera), and **Choose File**
  (**Choose Files** with `multiple`). (`contextMenuInteraction:configurationForMenuAtLocation:`)
- [Source] The menu is shown only when `accept` allows images or videos, or is empty,
  and `webkitdirectory` is not set. Otherwise the input goes straight to the Files picker
  (`showDocumentPickerMenu`).
- [Source] With the `capture` attribute, the camera opens directly and there is no menu
  (`presentWithParameters:`, `_shouldMediaCaptureOpenMediaDevice`).
- [Source] **Photo Library** opens the system photo picker (`PHPickerViewController`).
  **Choose File** opens the system document picker (`UIDocumentPickerViewController`),
  the same browser as the Files app.
- [Inferred] The document picker shows whatever the Files app shows: iCloud Drive, On My
  iPad, connected USB drives and file servers, and other apps' storage such as Dropbox.
  WebKit does not choose these; the system picker does.

### How `accept` changes it

- [Source] Each `accept` entry is turned into a system file type (a UTI). File
  extensions (`.png`) are first turned into a MIME type through WebKit's own table, then
  into a UTI. An entry WebKit can't map is dropped without warning. If nothing maps, or
  `*/*` is present, every file is allowed (`UTIsForMIMETypes`, `presentWithParameters:`).
- [Source] The Files picker only lets the user pick files of the accepted types
  (`showFilePickerMenu` passes them as `documentTypes`). [Observed] Other files are shown
  "grayed out and not selectable"
  ([bug 190982](https://bugs.webkit.org/show_bug.cgi?id=190982), 2019).
- [Source] `image/*` and `video/*` map to "any image" and "any movie". The photo picker is
  then filtered to photos only or videos only when only one of the two is accepted
  (`_showPhotoPicker`).
- [Source] **`audio/*` maps to "movie", not "audio"**, with the comment "UIImagePickerController
  doesn't allow audio-only recording, so show the video recorder". So `accept="audio/*"`
  shows Photo Library and Take Video, and in the Files picker only movies can be picked.
  This is [WebKit bug 242110](https://bugs.webkit.org/show_bug.cgi?id=242110), open since
  2022 (iOS 15); its reporter traces it to a 2019 change (r250410). [Observed] The
  WordPress editor team lists exact audio types because iOS Safari lacks `audio/*`
  support ([GutenbergKit PR 137](https://github.com/wordpress-mobile/GutenbergKit/pull/137)).
- [Source] A specific audio type such as `audio/mpeg` or `.mp3` maps to the matching UTI,
  shows no menu, and opens the Files picker.

**What Grimoire's current desktop filters would do as `accept` values** (the lists come
from `ledger-image.svelte.ts`, `MapPane.svelte`, `thumbnail-actions.ts`,
`ScenePane.svelte` and `pdf/import.ts`):

| Use                                       | Extensions today                    | On iPad, if passed as `accept`                                                                                                                                                                                   |
| ----------------------------------------- | ----------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Map image, image in a note, scene picture | png, jpg, jpeg, webp (gif for some) | Menu with Photo Library (photos arrive as JPEG, §2), Take Photo, Choose File. In Files, HEIC files are greyed out, because HEIC is not on the list. [Inferred from Source]                                       |
| PDF                                       | pdf                                 | Straight to the Files picker, PDFs only. [Source]                                                                                                                                                                |
| Scene audio                               | mp3, wav, ogg, flac, m4a, aac       | Straight to the Files picker. mp3, wav, m4a and aac map to known types. Whether WebKit and iPadOS know `ogg` and `flac` well enough to map them is not documented; if not, those files are greyed out. **Test.** |
| Ledger zip (from #251)                    | zip                                 | Straight to the Files picker, zips only. [Inferred from Source]                                                                                                                                                  |

### Several files at once

- [Source] With `multiple`, the photo picker has no selection limit
  (`setSelectionLimit:0`) and the document picker allows multiple selection
  (`setAllowsMultipleSelection:`). Without it, one item.

### A whole folder (`webkitdirectory`)

- [Vendor] "WebKit for Safari 18.4 adds iOS support for the webkitdirectory attribute."
  The document picker opens at once, with files greyed out; the user goes into the folder
  and taps **Open**
  ([WebKit Features in Safari 18.4](https://webkit.org/blog/16574/webkit-features-in-safari-18-4/),
  2025-03-31). Before 18.4 the attribute was ignored and a single file was picked
  ([bug 271705](https://bugs.webkit.org/show_bug.cgi?id=271705); [Compat]
  [caniuse](https://caniuse.com/input-file-directory) lists iOS 18.4+).
- [Source] With `webkitdirectory` there is no menu, so a folder can't come from Photos.
  The picker opens the folder in place and WebKit copies it into a temporary folder
  itself (`showFilePickerMenu`, `documentPicker:didPickDocumentsAtURLs:`).
- Whether `webkitRelativePath` is filled in for nested subfolders, and whether more than
  one folder can be picked with `multiple`, is not documented. **Test.**

---

## 2. Photos: HEIC, Live Photos and videos

### HEIC becomes JPEG when it comes from Photo Library

- [Source] WebKit asks the photo picker for the "compatible" version of each item unless
  an internal setting, `PhotoPickerPrefersOriginalImageFormat`, is on
  (`_preferredAssetRepresentationMode`). That setting is **off by default**
  ([UnifiedWebPreferences.yaml](https://github.com/WebKit/WebKit/blob/main/Source/WTF/Scripts/Preferences/UnifiedWebPreferences.yaml)).
  So `accept` makes no difference to the format of a photo from Photo Library.
- [Vendor] What "compatible" means, from the WebKit commit that added the setting:
  "selected content has always been transcoded to JPEG (for images) and H.264 (for
  video)" ([commit 275726@main](https://github.com/WebKit/WebKit/pull/25443), March 2024).
- [Vendor] History: that commit turned original formats on, so HEIC would arrive as
  HEIC unless `accept` excluded it. Seven weeks later it was turned back off because Adobe
  Express broke ("Fix by restoring the old behavior";
  [278196@main](https://bugs.webkit.org/show_bug.cgi?id=273444), 2024-04-30). The default
  has been off since then (checked on `main`).
- [Source] The many web reports that "the order of `accept` decides the format"
  ([bug 292350](https://bugs.webkit.org/show_bug.cgi?id=292350),
  [bug 303803](https://bugs.webkit.org/show_bug.cgi?id=303803)) are about a second
  conversion step that runs **only on macOS** (`didChooseFilesForOpenPanelWithImageTranscoding`
  in [WebPageProxy.cpp](https://github.com/WebKit/WebKit/blob/main/Source/WebKit/UIProcess/WebPageProxy.cpp)
  is `#if PLATFORM(MAC)`). It does not apply on iPad.
- [Observed] Since iOS 17 the photo picker has an **Options** button with a Format
  choice: Automatic, Current, Most Compatible
  ([Apple Developer Forums 743037](https://developer.apple.com/forums/thread/743037), Dec
  2023). Whether a user's choice there overrides what WebKit asked for is not documented.
  **Test.**
- [Source] WebKit also sets a private picker flag, `_setAllowsDownscaling:YES`. [Inferred]
  From the name, the picker may offer to send a smaller image. **Test.**
- [Observed] A 2022 report says the converted JPEG loses its EXIF data on iOS
  ([bug 207088](https://lists.webkit.org/pipermail/webkit-unassigned/2022-December/1075175.html)).
  **Test** on iPadOS 27.

### HEIC stays HEIC when it comes from Files

- [Source] **Choose File** hands the page the file the document picker imported, byte for
  byte. Nothing on iOS converts it (`documentPicker:didPickDocumentsAtURLs:`; the
  conversion step above is macOS only). So a HEIC saved in Files arrives as HEIC, if
  `accept` lets it be picked.

### Camera

- [Source] A photo taken through **Take Photo** that has no file of its own is saved as a
  JPEG at quality 0.8 named `image.jpg` (`_uploadItemForJPEGRepresentationOfImage:`).
  Whether the camera picker ever returns a HEIC file instead is not settled. **Test.**

### Live Photos

- [Source] For each picked item WebKit takes a movie if the item offers one, otherwise an
  image (`_uploadItemFromResult:`). It never sends both.
- [Inferred] A Live Photo is offered as a photo, with the motion part kept separate, so
  the page should get the still image only. No source states this for Safari. **Test.**

### Videos

- [Source] In "compatible" mode the photo picker itself re-encodes videos. In the other
  mode WebKit re-encodes them to QuickTime itself, "for compatibility" (`picker:didFinishPicking:`,
  `WKFileUploadMediaTranscoder`). Either way the page gets a re-encoded copy, not the
  original.
- [Observed] Converting large items happens after tapping **Add**, with no progress shown;
  "It just looks like nothing happens"
  ([Apple Developer Forums 743037](https://developer.apple.com/forums/thread/743037)).

---

## 3. Audio and PDFs from the Files app

- [Source] WebKit sets **no type or size limit** of its own. The only filter is `accept`
  (§1).
- [Source] Every picked file is copied (Files) or moved (Photos) into a WebKit temporary
  folder before the page gets it, and those folders are deleted when the page goes away
  (`_moveToNewTemporaryDirectory:`, `_removeTemporaryDirectoriesWhenDeallocated:`).
  [Inferred] So a 1 GB file needs about 1 GB of free space on the iPad to be picked.
- [Inferred] The `File` the page gets is backed by that copy on disk, so picking it costs
  no memory. Reading it whole (`arrayBuffer()`) does. Memory limits are a separate map
  item (_Big maps and PDFs within iPad Safari's memory_).
- Grimoire's own limit is 100 MB per file (ADR-0021), well inside anything found here.

### Files on iCloud Drive or another location that aren't downloaded yet

- [Source] **Choose File** uses the document picker in import mode, so the system hands
  WebKit a copy it has already imported ("When using UIDocumentPickerModeOpen … urlsFromUIKit
  consists of urls pointing directly to selected items rather than imported copies";
  import mode is the other case).
- [Inferred] An import needs the file's contents, so iPadOS downloads an iCloud file
  before Safari gets it. The same should hold for other storage providers in Files and for
  connected drives. Nothing from Apple says so for Safari.
- [Observed] Reports from iOS 9 to 11 said a never-opened iCloud file failed to read
  (`NOT_READABLE_ERR`) and opening it in another app first fixed it. The bug was closed in
  2022 by a WebKit reviewer who wrote that it "should now be fixed in shipping software"
  ([bug 151975](https://bugs.webkit.org/show_bug.cgi?id=151975)). **Test** on iPadOS 27,
  including with the iPad offline.
- [Source] A picked folder (`webkitdirectory`) is not imported by the system. WebKit
  copies it under a file coordinator, which is how iPadOS fetches iCloud contents.
  [Inferred] Not-downloaded files inside it should be fetched during the copy. **Test.**

### A recent bug that empties uploads

- [Observed, Vendor] From iPadOS 26.5.2, sending a disk-backed `File` with `fetch` or
  XHR could send an **empty body** (`Content-Length: 0`) with no error. Reports include
  files dropped from the Files app on iPadOS and iOS 27. WebKit fixed it on 2026-10-10
  (323318@main) and merged it to a Safari release branch on 2026-10-17
  ([bug 319985](https://bugs.webkit.org/show_bug.cgi?id=319985)). Which iPadOS release
  carries the fix is not stated. The workaround reported was copying the file into a new
  in-memory `Blob` first. **Test** on the current iPadOS 27 release.

---

## 4. Drag and drop from other apps

- [Vendor] "On iOS, directory upload is supported when dragging folders from the Files
  app and dropping into web pages." Dropped files are "accessible through
  `DataTransfer.files` and `DataTransfer.items`", and "Files" is added to
  `DataTransfer.types`
  ([Clipboard API Improvements](https://webkit.org/blog/8170/clipboard-api-improvements/),
  2018).
- [Source] For each dropped item WebKit loads the source app's "highest fidelity"
  representation into a temporary file
  ([WebItemProviderPasteboard.mm](https://github.com/WebKit/WebKit/blob/main/Source/WebCore/platform/ios/WebItemProviderPasteboard.mm),
  `typeIdentifiersToLoad:`). Which representation Photos and Mail offer first (HEIC or
  JPEG; a Live Photo's still or its video) is not documented. **Test.**
- [Source] **A dropped HEIC stays HEIC**, except on one site. WebKit converts dropped HEIC
  to JPEG only for sites on a quirks list, which today holds only uhc.com
  (`shouldTranscodeHEICImagesForPage` in
  [WebPasteboardProxyCocoa.mm](https://github.com/WebKit/WebKit/blob/main/Source/WebKit/UIProcess/Cocoa/WebPasteboardProxyCocoa.mm);
  [309872@main](https://bugs.webkit.org/show_bug.cgi?id=310605), March 2026).
- [Vendor] A change in February 2026 had converted dropped HEIC to JPEG on every site
  ([307797@main](https://bugs.webkit.org/show_bug.cgi?id=292350)). Safari 27.0's notes
  list "Fixed an issue where HEIC images were incorrectly converted to JPEG when uploaded
  via drag-and-drop or file input"
  ([WebKit Features for Safari 27.0](https://webkit.org/blog/18325/webkit-features-for-safari-27-0/),
  2026-09-17). [Inferred] So some iPadOS 26.x releases may have converted dropped HEIC.
- [Vendor] Between apps, the user touches and holds an item and drags it into the other
  app; it works with both apps on screen or by bringing the other app up mid-drag
  ([Move and copy items with drag and drop on iPad](https://support.apple.com/guide/ipad/drag-and-drop-ipadaa83b207/ipados)).
- **Window arrangements.** iPadOS 26 replaced Split View and Slide Over with free-form
  windows; Slide Over came back in 26.1 and Stage Manager stayed [Observed:
  [MacRumors](https://www.macrumors.com/2025/11/03/apple-releases-ipados-26-1/),
  [9to5Mac](https://9to5mac.com/2025/06/09/psa-ipados-26-removes-split-view-and-slide-over-multitasking-features/)].
  No source says a page gets dropped files differently in any arrangement, and WebKit's
  code has no such switch. [Inferred] The same in all of them. **Test** dragging from
  Files, Photos and Mail with Safari windowed, in Slide Over and in Stage Manager.

---

## 5. Paste

- [Vendor] In a `paste` event, a page can read `clipboardData.items` and `files`. WebKit
  "exposes PNG images as files when there are images in the system pasteboard"
  ([Clipboard API Improvements](https://webkit.org/blog/8170/clipboard-api-improvements/)).
  [Inferred] So an image copied in Photos arrives as a PNG file. Whether a HEIC copied
  from Photos arrives as PNG, JPEG or HEIC is not documented. **Test.**
- [Vendor] `navigator.clipboard.read()` exists since Safari 13.1. It needs a user
  gesture; outside one, it fails at once. On iOS a callout with a single **Paste** button
  appears, and the read only goes ahead if the user taps it. No callout is shown if a page
  of the same origin wrote the clipboard. Images come out as `image/png` only
  ([Async Clipboard API](https://webkit.org/blog/10855/async-clipboard-api/), 2020).
- [Vendor] Recent fixes: Safari 27.0 "Fixed the Async Clipboard API to request paste
  access asynchronously"; Safari 27.2 fixed user activation being discarded, which made
  "APIs gated on user activation (such as the Clipboard API)" fail on the first try
  ([27.0](https://webkit.org/blog/18325/webkit-features-for-safari-27-0/),
  [27.2](https://webkit.org/blog/18515/webkit-features-for-safari-27-2/)).

---

## 6. Saving out

- [Compat] `<a download>` works on iOS since Safari 13, including `blob:` links
  ([MDN browser-compat-data](https://github.com/mdn/browser-compat-data/blob/main/html/elements/a.json)).
- [Vendor] Safari puts downloads in the **Downloads** folder; in Files: Browse, iCloud
  Drive, Downloads. A **Downloads** button appears next to the search field to see
  progress and open finished files
  ([Where to find downloads on your iPhone or iPad](https://support.apple.com/en-us/102440),
  2025-12-17; [Find your downloaded files on iPad](https://support.apple.com/guide/ipad/find-your-downloaded-files-on-ipad-ipad8cef35dc/ipados)).
  The user can change the folder in Settings, Apps, Safari, Downloads: iCloud Drive, On
  My iPad, or Other. The page can't choose the folder or the name beyond the `download`
  attribute.
- Whether Safari asks before a download starts, and whether a `blob:` link behaves like
  a server download, is not documented for iPadOS 27. **Test.**
- [Compat] The Web Share API can share files (`navigator.share({ files })`, listed from
  Safari 14) ([MDN](https://github.com/mdn/browser-compat-data/blob/main/api/Navigator.json)).
  [Vendor] The share sheet has **Save to Files**, where the user picks the folder
  (Apple's guide uses it for PDFs:
  [Download a PDF](https://support.apple.com/guide/ipad/download-a-pdf-ipade2917f90/ipados)).
  Whether Safari lets a page share a zip this way is not documented. **Test.**
- [Compat] There is **no "Save as…" dialog**: `showSaveFilePicker()`,
  `showOpenFilePicker()` and `showDirectoryPicker()` are not in Safari on any platform.
  The origin-private file system (`navigator.storage.getDirectory()`) exists since Safari
  15.2, but it is private to the site and does not appear in Files
  ([MDN](https://developer.mozilla.org/en-US/docs/Web/API/File_System_API/Origin_private_file_system)).

---

## 7. Installed to the Home Screen

- [Vendor] Since iPadOS 26, "By default, every website added to the Home Screen opens as
  a web app"; the user can turn off **Open as Web App** when adding it
  ([WebKit Features in Safari 26.0](https://webkit.org/blog/17333/webkit-features-in-safari-26-0/)).
- [Inferred] The file picker, drag and drop and paste come from WebKit, and an installed
  web app runs on the same WebKit, so they should behave the same. No source says
  otherwise. **Test.**
- **Downloads are the known difference.** [Observed] For years, `<a download>` in an
  installed web app has failed silently or shown a preview with no clear way to save
  ([bug 209407](https://bugs.webkit.org/show_bug.cgi?id=209407), 2020;
  [bug 275288](https://bugs.webkit.org/show_bug.cgi?id=275288), iOS 17). A file sent with
  `Content-Disposition: attachment` opens an "Open in …" screen "that prohibits further
  navigation inside the Web App", until the app is force-quit
  ([bug 290847](https://bugs.webkit.org/show_bug.cgi?id=290847), iOS 18.4 and 16.7,
  still open).
- [Vendor] WebKit's position is that this is Safari's web-app shell, not WebKit: "It
  doesn't depend on WebKit, so I will close it here"; it went to Apple's internal tracker
  ([bug 275288](https://bugs.webkit.org/show_bug.cgi?id=275288), 2024). No public fix.
  **Test** on iPadOS 27, for `blob:` downloads, server downloads and Save to Files
  through the share sheet.
- [Compat] An installed web app can't appear as a target in other apps' share sheets
  (`share_target`) or open files from Files (`file_handlers`). Neither is in Safari
  ([MDN share_target](https://developer.mozilla.org/en-US/docs/Web/Progressive_web_apps/Manifest/Reference/share_target),
  [file_handlers](https://developer.mozilla.org/en-US/docs/Web/Progressive_web_apps/Manifest/Reference/file_handlers)).

---

## 8. What differs on iPadOS 18 and 26

| Topic                              | iPadOS 18                                                    | iPadOS 26                                                     | iPadOS 27                                  |
| ---------------------------------- | ------------------------------------------------------------ | ------------------------------------------------------------- | ------------------------------------------ |
| Folder picking (`webkitdirectory`) | From 18.4 [Vendor]. Before that, one file is picked instead. | Yes                                                           | Yes                                        |
| HEIC from Photo Library            | JPEG [Source, unchanged since 2024]                          | JPEG                                                          | JPEG                                       |
| HEIC dropped on a page             | HEIC [Inferred]                                              | Possibly JPEG in some 26.x releases (§4) [Inferred]           | HEIC [Vendor, Source]                      |
| Empty upload bug (§3)              | Not reported                                                 | From 26.5.2 [Observed]                                        | Reported; fixed in WebKit, release unknown |
| Window arrangements                | Split View, Slide Over, Stage Manager                        | Windows and Stage Manager; Slide Over back in 26.1 [Observed] | Same as 26 [Inferred]                      |
| Home Screen sites                  | Open as a web app if the site asks to                        | Open as a web app by default [Vendor]                         | Same as 26 [Inferred]                      |

---

## 9. What only a device test can settle

1. **Photo picker format.** Pick a HEIC photo through Photo Library with `accept`
   empty, `image/*`, and `image/heic`; confirm it always arrives as JPEG. Then set the
   picker's own Options to Current and see whether that wins. Check whether a smaller size
   is offered, and whether EXIF survives.
2. **Live Photos and videos.** What a Live Photo turns into, from Photo Library and when
   dragged from Photos. How long a few-minute video takes to re-encode, and what the user
   sees meanwhile.
3. **Audio `accept`.** Confirm `audio/*` greys out MP3s. Confirm a list of extensions
   (`.mp3,.wav,.ogg,.flac,.m4a,.aac`) lets each type be picked, especially `ogg` and
   `flac`.
4. **iCloud and other locations.** Pick an iCloud Drive file that isn't downloaded, with
   the iPad online and offline; a file on a USB drive; a file in a third-party provider.
5. **Folders.** `webkitdirectory` with nested subfolders: is `webkitRelativePath` filled
   in, and can `multiple` pick two folders? Dropping a folder from Files.
6. **Drag and drop.** From Files, Photos and Mail, with Safari windowed, in Slide Over and
   in Stage Manager. What type a photo arrives as.
7. **Paste.** An image copied in Photos, pasted into a `paste` handler and read through
   `navigator.clipboard.read()`: what type, and does the Paste button appear?
8. **Uploads.** Send a picked and a dropped `File` with `fetch` on the current iPadOS 27
   release and check the server gets the full body (§3).
9. **Saving.** A `blob:` zip download: is there a prompt, where does it land, and does
   Save to Files through `navigator.share({ files })` accept a zip?
10. **Home Screen web app.** Repeat 1, 6, 7 and 9 in the installed app. Downloads are the
    likeliest to differ.

A test page needs only: a few file inputs with different `accept` values (one with
`multiple`, one with `webkitdirectory`), a drop zone, a `paste` listener and a button
calling `navigator.clipboard.read()`. Each should list name, `type`, `size` and
`webkitRelativePath` for what arrives. Add a button that downloads a generated zip and
one that shares it.

---

## Sources

**WebKit source** (read on `main`, 2026-12-07)

- [Source/WebKit/UIProcess/ios/forms/WKFileUploadPanel.mm](https://github.com/WebKit/WebKit/blob/main/Source/WebKit/UIProcess/ios/forms/WKFileUploadPanel.mm): the menu, `accept` mapping, photo and document pickers, camera, folders, temporary copies
- [Source/WebKit/UIProcess/ios/WKPickerPresenter.mm](https://github.com/WebKit/WebKit/blob/main/Source/WebKit/UIProcess/ios/WKPickerPresenter.mm): where the photo picker's format setting is read
- [Source/WTF/Scripts/Preferences/UnifiedWebPreferences.yaml](https://github.com/WebKit/WebKit/blob/main/Source/WTF/Scripts/Preferences/UnifiedWebPreferences.yaml): `PhotoPickerPrefersOriginalImageFormat`, default off
- [Source/WebKit/UIProcess/WebPageProxy.cpp](https://github.com/WebKit/WebKit/blob/main/Source/WebKit/UIProcess/WebPageProxy.cpp): the macOS-only conversion by `accept`
- [Source/WebCore/platform/graphics/cg/ImageUtilitiesCG.cpp](https://github.com/WebKit/WebKit/blob/main/Source/WebCore/platform/graphics/cg/ImageUtilitiesCG.cpp): `findImagesForTranscoding`
- [Source/WebKit/UIProcess/Cocoa/WebPasteboardProxyCocoa.mm](https://github.com/WebKit/WebKit/blob/main/Source/WebKit/UIProcess/Cocoa/WebPasteboardProxyCocoa.mm): HEIC conversion on drop, quirk sites only
- [Source/WebCore/platform/ios/WebItemProviderPasteboard.mm](https://github.com/WebKit/WebKit/blob/main/Source/WebCore/platform/ios/WebItemProviderPasteboard.mm): which representation of a dropped item is loaded

**WebKit commits and bugs**

- [275726@main / PR 25443](https://github.com/WebKit/WebKit/pull/25443): original formats from the photo picker (2024-03)
- [278196@main / bug 273444](https://bugs.webkit.org/show_bug.cgi?id=273444): turned back off for Adobe Express (2024-04-30)
- [bug 267277](https://bugs.webkit.org/show_bug.cgi?id=267277), [bug 292350 / 307797@main](https://bugs.webkit.org/show_bug.cgi?id=292350), [bug 303803](https://bugs.webkit.org/show_bug.cgi?id=303803), [bug 310605 / 309872@main](https://bugs.webkit.org/show_bug.cgi?id=310605): HEIC conversion on pick and drop
- [bug 242110](https://bugs.webkit.org/show_bug.cgi?id=242110): `audio/*` treated as video (open)
- [bug 271705](https://bugs.webkit.org/show_bug.cgi?id=271705): `webkitdirectory` on iOS
- [bug 151975](https://bugs.webkit.org/show_bug.cgi?id=151975): iCloud files that aren't downloaded
- [bug 319985](https://bugs.webkit.org/show_bug.cgi?id=319985): empty upload bodies (iPadOS 26.5.2 to 27)
- [bug 209407](https://bugs.webkit.org/show_bug.cgi?id=209407), [bug 275288](https://bugs.webkit.org/show_bug.cgi?id=275288), [bug 290847](https://bugs.webkit.org/show_bug.cgi?id=290847): downloads in Home Screen web apps

**WebKit blog and release notes**

- [Clipboard API Improvements](https://webkit.org/blog/8170/clipboard-api-improvements/) (2018)
- [Async Clipboard API](https://webkit.org/blog/10855/async-clipboard-api/) (2020)
- [WebKit Features in Safari 18.4](https://webkit.org/blog/16574/webkit-features-in-safari-18-4/) (2025-03-31)
- [WebKit Features in Safari 26.0](https://webkit.org/blog/17333/webkit-features-in-safari-26-0/) (2025-09-15)
- [WebKit Features for Safari 27.0](https://webkit.org/blog/18325/webkit-features-for-safari-27-0/) (2026-09-17), [27.1](https://webkit.org/blog/18486/webkit-features-for-safari-27-1/) (2026-10-23), [27.2](https://webkit.org/blog/18515/webkit-features-for-safari-27-2/) (2026-10-26)

**Apple Support**

- [Where to find downloads on your iPhone or iPad](https://support.apple.com/en-us/102440)
- [Find your downloaded files on iPad](https://support.apple.com/guide/ipad/find-your-downloaded-files-on-ipad-ipad8cef35dc/ipados)
- [Download a PDF from Safari to your iPad](https://support.apple.com/guide/ipad/download-a-pdf-ipade2917f90/ipados)
- [Move and copy items with drag and drop on iPad](https://support.apple.com/guide/ipad/drag-and-drop-ipadaa83b207/ipados)

**Compat data**

- [MDN browser-compat-data](https://github.com/mdn/browser-compat-data): `a.download`, `Navigator.share`, `HTMLInputElement.webkitdirectory`, `Window.showSaveFilePicker`, `FileSystemFileHandle`, manifest `share_target` and `file_handlers`
- [caniuse: directory selection from file input](https://caniuse.com/input-file-directory)

**Developer reports**

- [Apple Developer Forums 743037](https://developer.apple.com/forums/thread/743037): the photo picker's Format options (iOS 17)
- [GutenbergKit PR 137](https://github.com/wordpress-mobile/GutenbergKit/pull/137): exact audio types instead of `audio/*`
- [WebKit bug 207088 thread](https://lists.webkit.org/pipermail/webkit-unassigned/2022-December/1075175.html): EXIF lost on converted photos
- [MacRumors: iPadOS 26.1](https://www.macrumors.com/2025/11/03/apple-releases-ipados-26-1/), [9to5Mac: iPadOS 26 removes Split View and Slide Over](https://9to5mac.com/2025/06/09/psa-ipados-26-removes-split-view-and-slide-over-multitasking-features/)
