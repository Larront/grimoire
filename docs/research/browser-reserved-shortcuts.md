# Research: which keyboard shortcuts browsers keep from a web page

Findings for [#256](https://github.com/Larront/grimoire/issues/256), on the map
[Grimoire on the web](https://github.com/Larront/grimoire/issues/242).

Researched 2026-12-04. Current releases at that date: Chrome 159 and Edge 159 (Edge
follows Chromium's version numbers), Firefox 161 (ESR 153), Safari 27 on macOS 27 and
iPadOS 27. Facts only. Which keys Grimoire should use instead is a separate decision
([#257](https://github.com/Larront/grimoire/issues/257)).

**How to read the confidence marks**

- **[Spec]**: a W3C/WICG/WHATWG specification.
- **[Vendor]**: written by the browser or OS maker: Apple, Microsoft, Mozilla or Google
  documentation, release notes, or a comment by one of their engineers on a bug tracker.
- **[Source]**: read directly from the browser's source code on `main` (Chromium,
  Firefox, WebKit) on 2026-12-04. This is what the code does. It has not been checked
  in a running browser.
- **[Compat]**: MDN browser-compat-data or caniuse. Maintained by the community from testing.
- **[Observed]**: reports from developers. Not confirmed by the vendor, not reproduced here.
- **[Inferred]**: follows from the evidence but nobody states it directly. Mostly used
  for Edge, whose own code is closed. Edge is built on Chromium.
- **Test**: no source found settles it. Only trying it on a real device can.

---

## 1. How each browser decides

**Chrome and Edge.** Chromium keeps a short, fixed list of "reserved" commands. For a
key bound to one of these, the browser acts at once and the page never sees the keydown.
Every other browser shortcut goes to the page first. If the page calls `preventDefault()`,
the browser does nothing.

- [Source] The list (`kReservedCommandIds` in
  [accelerator_table.cc](https://github.com/chromium/chromium/blob/main/chrome/browser/ui/accelerator_table.cc)):
  close tab, close window, new incognito window, new isolated window, new tab, new
  window, restore tab, select next tab, select previous tab, cycle to next tab (Ctrl+Tab),
  cycle to previous tab (Ctrl+Shift+Tab), exit.
- [Source] `BrowserView::PreHandleKeyboardEvent`
  ([browser_view.cc](https://github.com/chromium/chromium/blob/main/chrome/browser/ui/views/frame/browser_view.cc))
  runs a reserved command and returns `HANDLED`, so the event is not sent to the page. A
  browser command that is not reserved is left for after the page has seen it.
- [Source] macOS works the same way. `ChromeCommandDispatcherDelegate prePerformKeyEquivalent:`
  runs a command before the page only if `IsReservedCommandOrKey` says it is reserved
  ([chrome_command_dispatcher_delegate.mm](https://github.com/chromium/chromium/blob/main/chrome/browser/ui/cocoa/chrome_command_dispatcher_delegate.mm),
  [browser_native_widget_mac.mm](https://github.com/chromium/chromium/blob/main/chrome/browser/ui/views/frame/browser_native_widget_mac.mm)).
  Chromium's own doc: "Websites can override most hotkeys"
  ([about_hotkeys_and_keycodes.md](https://github.com/chromium/chromium/blob/main/docs/mac/about_hotkeys_and_keycodes.md)).
  macOS system hotkeys (Cmd+Space, Cmd+Tab and so on) never reach the page.
- [Vendor] Chromium's shortcut guide gives the same order: OS reserved, then browser
  reserved ("e.g., `Ctrl+W`, `Ctrl+N`"), then the page, then the browser's other shortcuts
  ([keyboard_shortcuts.md](https://github.com/chromium/chromium/blob/main/docs/ui/learn/keyboard_shortcuts.md), FAQ Q4).
- [Inferred] Edge is Chromium with Microsoft's additions. Its key bindings match
  Chrome's for every shortcut in this report
  ([Microsoft Edge keyboard shortcuts](https://support.microsoft.com/en-us/help/4531783/microsoft-edge-keyboard-shortcuts)).
  Whether Microsoft reserves anything extra is not public.

**Firefox.** Each browser shortcut is a `<key>` element. Those marked `reserved="true"`
are kept: Firefox runs them and the page's ordinary listeners never see the keydown. All
other browser shortcuts go to the page first, and `preventDefault()` stops them.

- [Source] Marked `reserved="true"` in
  [browser-sets.inc.xhtml](https://github.com/mozilla-firefox/firefox/blob/main/browser/base/content/browser-sets.inc.xhtml):
  new window (Ctrl/Cmd+N), new tab (Ctrl/Cmd+T), close tab (Ctrl/Cmd+W), close window
  (Ctrl/Cmd+Shift+W), new private window (Ctrl/Cmd+Shift+P), quit.
- [Source] A reserved key is marked with `MarkAsReservedByChrome()`, which stops the event
  going to the web page's process and hides it from the page's normal listeners, "because
  it shouldn't be cancelable" ([BasicEvents.h](https://github.com/mozilla-firefox/firefox/blob/main/widget/BasicEvents.h),
  [GlobalKeyListener.cpp](https://github.com/mozilla-firefox/firefox/blob/main/dom/events/GlobalKeyListener.cpp)).
- [Source] Ctrl+Tab is not a `<key>`. It is handled by the tab switcher in the browser
  window before the page, and the page's `preventDefault()` is only honoured under
  fullscreen keyboard lock (section 3)
  ([browser-ctrlTab.mjs](https://github.com/mozilla-firefox/firefox/blob/main/browser/components/tabbrowser/content/browser-ctrlTab.mjs), `onKeyDown`).
- [Source] A user can block a site from overriding shortcuts. The per-site permission
  "Override keyboard shortcuts" defaults to allowed (`permissions.default.shortcuts` = 0 in
  [firefox.js](https://github.com/mozilla-firefox/firefox/blob/main/browser/app/profile/firefox.js)).
  If a user blocks it, every non-reserved browser shortcut is also kept from that site.
- [Source, Observed] Since Firefox 147 users can rebind Firefox's own shortcuts at
  `about:keyboard` (`browser/components/customkeys`; announced on Mozilla Connect). A
  user's changes can move which keys clash.

**Safari on macOS.** WebKit gives the page the first chance at every Cmd shortcut.
Safari itself is closed source, and it keeps a few for itself before WebKit sees them.

- [Source] `WebViewImpl::performKeyEquivalent` sends key combinations to the page first,
  "This lets webpages have a crack at intercepting key-modified keypresses"
  ([WebViewImpl.mm](https://github.com/WebKit/WebKit/blob/main/Source/WebKit/UIProcess/mac/WebViewImpl.mm)).
  The same function notes that for Cmd+= the page sees Cmd+= before AppKit tries Cmd++.
- [Vendor, 2016] Masayuki Nakano (Mozilla) listed what Safari on Mac does not send to
  pages: Cmd+N, Cmd+W, Cmd+Q, Cmd+T, Ctrl+Tab, Ctrl+Shift+Tab, Cmd+R, Cmd+L, Ctrl+Home
  ([w3c/uievents#65](https://lists.w3.org/Archives/Public/public-webapps-github/2016Jan/0255.html)).
  This is ten years old and Safari's own code cannot be checked. **Test** on current Safari.
- [Observed, 2015] Safari 8 let pages override Cmd+S, Cmd+P, Cmd+F and Cmd+D but not Cmd+T
  ([robin-drexler.com](https://www.robin-drexler.com/2015/07/07/overriding-default-browser-shortcuts)).

**Safari on iPadOS with a hardware keyboard.** Safari's shortcuts are UIKit key commands.

- [Vendor, 2019] WebKit changed iOS to match Mac: text editing commands are acted on at
  keydown, "app key commands (e.g. Command + F in Safari) on keypress", so a page that
  calls `preventDefault()` on keydown stops them. Before this, Cmd+F opened Safari's Find
  even when the page prevented it. Daniel Bates (WebKit), committed r240285 on 2019-01-22
  ([bug 192897](https://bugs.webkit.org/show_bug.cgi?id=192897);
  [bug 191768](https://bugs.webkit.org/show_bug.cgi?id=191768) is the original report).
  Nothing says whether Safari routes _every_ shortcut this way, such as Cmd+W and Cmd+T.
  **Test.**
- [Vendor] iPadOS has system shortcuts that apps cannot take. Apple lists Cmd+W "Close a
  window", Cmd+M, Cmd+Tab, Cmd+Space (Spotlight), Cmd+Shift+3/4 and the Globe-key
  combinations ([Learn iPad keyboard shortcuts](https://support.apple.com/102393),
  published 2026-09-14, covers iPadOS 18 to 27). Since the iPadOS 26 window system, Cmd+W
  is listed under window management. Whether Safari still gets it first for its tabs is
  not documented. **Test.**
- Apple publishes no list of Safari's own iPad shortcuts. Holding Cmd in Safari shows them.

---

## 2. What Grimoire listens for

Collected from `ctrlKey|metaKey` handlers in `src/lib` and the Tiptap editor's keymaps.
"Ctrl or Cmd" means the handler accepts either key on any OS, so on a Mac both Cmd+X and
Ctrl+X trigger it. "Ctrl only" means Ctrl on every OS, including macOS.

| Shortcut                                                         | Action                                                                                   | Modifier                                                  | Where                                                                |
| ---------------------------------------------------------------- | ---------------------------------------------------------------------------------------- | --------------------------------------------------------- | -------------------------------------------------------------------- |
| Ctrl/Cmd+W                                                       | Close tab                                                                                | Ctrl or Cmd                                               | `AppShell.svelte`                                                    |
| Ctrl/Cmd+N                                                       | New note                                                                                 | Ctrl or Cmd; Ctrl+N is ignored while typing, Cmd+N is not | `AppShell.svelte`                                                    |
| Ctrl/Cmd+Shift+N                                                 | Quick Note                                                                               | Ctrl or Cmd                                               | `QuickNoteDialog.svelte`                                             |
| Ctrl+Tab, Ctrl+Shift+Tab                                         | Next / previous tab                                                                      | **Ctrl only**                                             | `AppShell.svelte`                                                    |
| Ctrl/Cmd+1–9                                                     | Go to tab 1–8, 9 = last                                                                  | Ctrl or Cmd                                               | `AppShell.svelte`                                                    |
| Ctrl/Cmd+K                                                       | Search palette                                                                           | Ctrl or Cmd                                               | `SearchPalette.svelte`                                               |
| Ctrl/Cmd+\\                                                      | Toggle sidebar                                                                           | Ctrl or Cmd                                               | `ui/sidebar/context.svelte.ts`                                       |
| Ctrl/Cmd+,                                                       | Settings                                                                                 | Ctrl or Cmd                                               | `AppShell.svelte`                                                    |
| Ctrl/Cmd+Shift+Space                                             | Pause / resume Scene (also the MediaPlayPause key)                                       | Ctrl or Cmd                                               | `AppShell.svelte`                                                    |
| Ctrl/Cmd+Shift+P                                                 | Preview the link at the caret                                                            | Ctrl or Cmd                                               | `editor/Editor.svelte`                                               |
| Ctrl/Cmd+S                                                       | Save note now                                                                            | Ctrl or Cmd                                               | `editor/Editor.svelte`                                               |
| Ctrl/Cmd+F                                                       | Find in PDF                                                                              | Ctrl or Cmd                                               | `panes/PdfPane.svelte`                                               |
| Ctrl/Cmd+= (or +), −, 0                                          | PDF zoom in / out / 100%                                                                 | Ctrl or Cmd                                               | `panes/PdfPane.svelte`                                               |
| Ctrl/Cmd+Z, Shift+Z, Y                                           | Undo / redo from a block grip or block field                                             | Ctrl or Cmd                                               | `editor/BlockHandle.svelte`, `lib/editor/node-view-connector.ts`     |
| Ctrl/Cmd+Enter                                                   | Palette: open in new tab; field: follow the link                                         | Ctrl or Cmd                                               | `SearchPalette.svelte`, `editor/LinkedTextField.svelte`              |
| Ctrl/Cmd+Shift+H                                                 | Raise the block grip                                                                     | Tiptap `Mod` (Cmd on Mac, Ctrl elsewhere)                 | `lib/editor/block-handle.ts`                                         |
| Ctrl/Cmd+B, I, U, E, Shift+S, Alt+C, Alt+0–6, Shift+7/8/9, Enter | Bold, italic, underline, code, strike, code block, paragraph/headings, lists, hard break | Tiptap `Mod`                                              | Tiptap 3.22.3 StarterKit defaults (read from `node_modules/@tiptap`) |

Tiptap's `Mod` means Cmd on macOS/iPadOS and Ctrl elsewhere, so the editor chords do not
answer to Ctrl on a Mac. Grimoire's own handlers accept both.

---

## 3. The table: does the page get it, and can it stop the browser?

**Legend**

- **Free**: the browser has no shortcut on this key. The page gets the keydown and
  nothing needs preventing.
- **Page first**: the browser has a shortcut, but the page gets the keydown first and
  `preventDefault()` stops the browser's action.
- **Kept**: the browser acts and the page cannot stop it. In Chrome, Edge and Firefox the
  page does not even get the keydown.
- **Test**: not settled by any source found.

Mac cells give the Cmd variant first. Grimoire's handlers also accept Ctrl on a Mac,
and the Ctrl variant is listed where it differs. Edge columns are [Inferred] from
Chromium plus Microsoft's shortcut list.

| Shortcut                                                                    | Chrome / Edge, Windows                                                               | Chrome / Edge, macOS                                                                                    | Firefox, Windows                                                                                                                                          | Firefox, macOS                                                                                          | Safari, macOS                                                                           | Safari, iPadOS (hardware keyboard)                                                    |
| --------------------------------------------------------------------------- | ------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------- |
| Ctrl/Cmd+W (close tab)                                                      | **Kept** (close tab) [Source]                                                        | Cmd: **Kept** [Source]. Ctrl: Free [Source]                                                             | **Kept** [Source]                                                                                                                                         | Cmd: **Kept** [Source]. Ctrl: Free [Source]                                                             | Cmd: **Kept** [Vendor 2016]. Ctrl: Free (no Safari binding listed by Apple)             | Cmd: Safari closes the tab; iPadOS lists Cmd+W as "Close a window" [Vendor]. **Test** |
| Ctrl/Cmd+N (new note)                                                       | **Kept** (new window) [Source]                                                       | Cmd: **Kept** [Source]. Ctrl: Free in the browser [Source]                                              | **Kept** (new window) [Source]                                                                                                                            | Cmd: **Kept** [Source]. Ctrl: Free [Source]                                                             | Cmd: **Kept** [Vendor 2016]. Ctrl: Free                                                 | **Test**                                                                              |
| Ctrl/Cmd+Shift+N (Quick Note)                                               | **Kept** (incognito / InPrivate window) [Source; Edge Vendor doc]                    | Cmd: **Kept** [Source]. Ctrl: Free [Source]                                                             | Page first (reopen closed window, not reserved) [Source]                                                                                                  | Cmd: Page first [Source]. Ctrl: Free [Source]                                                           | Cmd: Safari's New Private Window. **Test** (not in the 2016 list). Ctrl: Free           | **Test**                                                                              |
| Ctrl+Tab, Ctrl+Shift+Tab                                                    | **Kept** (cycle tabs) [Source]                                                       | **Kept**. Chrome on Mac binds Ctrl+Tab too [Source]                                                     | **Kept**. The page may see the keydown but cannot stop the switch [Source; Vendor 2016]                                                                   | **Kept**, same as Windows [Source]                                                                      | **Kept** [Vendor 2016; Apple lists Ctrl+Tab as next tab]                                | **Test** (Safari on iPad also switches tabs with Ctrl+Tab [Observed])                 |
| Ctrl/Cmd+1–9 (tab N)                                                        | Page first (select tab N, not reserved) [Source]                                     | Cmd: Page first [Source]. Ctrl: Free in Chrome; macOS can bind Ctrl+number to Spaces. **Test**          | Page first (not reserved) [Source]                                                                                                                        | Cmd: Page first [Source]. Ctrl: Free in Firefox                                                         | Cmd: Safari selects tab N [Vendor]. **Test**. Ctrl: Free                                | **Test**                                                                              |
| Ctrl/Cmd+K (palette)                                                        | Page first (focus search) [Source]                                                   | Cmd: Free [Source]. Ctrl: Free in the browser [Source]                                                  | Page first (web search) [Source]                                                                                                                          | Cmd: Page first (web search) [Source]. Ctrl: Free                                                       | Cmd: Free (no Safari binding listed) [Vendor]. **Test**                                 | iPadOS lists Cmd+K as "Add a web link" in text editing [Vendor]. **Test**             |
| Ctrl/Cmd+\\ (sidebar)                                                       | Free [Source]. Edge uses Ctrl+\\ only inside its own PDF viewer [Vendor]             | Free [Source]                                                                                           | Free [Source]                                                                                                                                             | Free [Source]                                                                                           | Cmd: Free (only Shift+Cmd+\\ is listed, for tab overview) [Vendor]                      | **Test**                                                                              |
| Ctrl/Cmd+, (Settings)                                                       | Free [Source]                                                                        | Cmd: Page first (Chrome Settings, not reserved) [Source]. Ctrl: Free                                    | Free [Source]                                                                                                                                             | Cmd: Firefox Settings, not marked reserved [Source]; native menu path not checked. **Test**. Ctrl: Free | Cmd: Safari Settings [Vendor]. **Test**. Ctrl: Free                                     | **Test**                                                                              |
| Ctrl/Cmd+Shift+Space (pause Scene)                                          | Free [Source]                                                                        | Cmd: macOS 27 takes it for Siri when Siri AI (Beta) is on [Vendor]; page then never sees it. Ctrl: Free | Free [Source]                                                                                                                                             | Cmd: same macOS 27 Siri clash [Vendor]. Ctrl: Free                                                      | Cmd: same macOS 27 Siri clash [Vendor]. Ctrl: Free                                      | **Test**                                                                              |
| Ctrl/Cmd+Shift+P (link preview)                                             | Page first (print with system dialog) [Source; Edge Vendor doc]                      | Cmd: Free (Chrome's Mac version is Cmd+Opt+P) [Source]. Ctrl: Free                                      | **Kept** (new private window) [Source; Microsoft's VS Code docs also say so]                                                                              | Cmd: **Kept** [Source]. Ctrl: Free                                                                      | Cmd: no Safari binding listed. **Test**                                                 | **Test**                                                                              |
| Ctrl/Cmd+S (save)                                                           | Page first (save page) [Source]                                                      | Page first [Source]                                                                                     | Page first [Source]                                                                                                                                       | Page first [Source]                                                                                     | Page first [Observed 2015, Safari 8]. **Test** on current Safari                        | **Test**                                                                              |
| Ctrl/Cmd+F (PDF find)                                                       | Page first [Source]                                                                  | Page first [Source]                                                                                     | Page first [Source]                                                                                                                                       | Page first [Source]                                                                                     | Page first [Observed 2015; Vendor 2019 says it works on Mac]                            | Page first since 2019 [Vendor]. **Test** on iPadOS 27                                 |
| Ctrl/Cmd+= / − / 0 (PDF zoom)                                               | Page first (zoom, not reserved) [Source]                                             | Cmd: Page first [Source]. Ctrl: Free                                                                    | Page first [Source]                                                                                                                                       | Cmd: Page first [Source]. Ctrl: Free                                                                    | Cmd: WebKit sends Cmd+= to the page first [Source]; Safari itself not checked. **Test** | **Test**                                                                              |
| Ctrl/Cmd+Z, Shift+Z, Y (undo/redo)                                          | Page first. These are editing commands, never reserved [Source; Vendor]              | Cmd: Page first. Cmd+Y is Chrome's History, not reserved [Source]. Ctrl: Free                           | Page first [Source]                                                                                                                                       | Cmd: Page first. Ctrl+Z toggles Firefox's sidebar on Mac, not reserved, so Page first [Source]          | Page first for Cmd+Z [Inferred: editing command]. Cmd+Y (History) **Test**              | **Test**                                                                              |
| Ctrl/Cmd+Enter                                                              | Free. Browsers only use it in the address bar [Source; Vendor]                       | Free [Source]                                                                                           | Free (address bar only)                                                                                                                                   | Free (address bar only)                                                                                 | Free. Apple lists Cmd+Return only for the Smart Search field [Vendor]                   | **Test**                                                                              |
| Ctrl/Cmd+Shift+H (block grip)                                               | Free in Chrome [Source]                                                              | Cmd: Page first (Chrome Home, not reserved) [Source]. Edge Mac: Home [Vendor]                           | Page first (History library, not reserved) [Source]                                                                                                       | Cmd: Page first (History sidebar, not reserved) [Source]                                                | Cmd: Safari Home [Vendor]. **Test**                                                     | **Test**                                                                              |
| Editor formatting chords (B, I, U, E, Shift+S, Alt+C, Alt+0–6, Shift+7/8/9) | Page first wherever bound: Ctrl+U view source, Ctrl+E search. None reserved [Source] | Page first wherever bound, e.g. Cmd+Opt+C opens DevTools Inspect. None reserved [Source]                | Page first wherever bound: Ctrl+B bookmarks sidebar, Ctrl+I page info, Ctrl+U view source, Ctrl+E search, Ctrl+Shift+S screenshot. None reserved [Source] | Page first wherever bound, same as Windows [Source]                                                     | **Test**                                                                                | **Test**                                                                              |

Notes on the table:

- **Every "Kept" key in Chrome, Edge and Firefox comes from a short list**: Ctrl/Cmd+W,
  Ctrl/Cmd+N, Ctrl/Cmd+T, Ctrl/Cmd+Shift+W, Ctrl+Tab, Ctrl+Shift+Tab, quit, and per browser
  Ctrl/Cmd+Shift+N (Chrome, Edge) or Ctrl/Cmd+Shift+P (Firefox). Everything else a browser
  binds is "page first" in those browsers [Source].
- **On macOS, Grimoire's Ctrl variants mostly avoid browser clashes**, because Mac browsers
  use Cmd. The exceptions are Ctrl+Tab, which every browser binds, and Firefox's Ctrl+Z.
  macOS has its own Ctrl bindings outside the browser: Ctrl+Space and Ctrl+Option+Space
  switch input source, and Ctrl+Command+Space opens the Character Viewer
  ([Mac keyboard shortcuts](https://support.apple.com/102650), published 2026-09-14).
  Ctrl+Shift+Space is not on Apple's list. In native text fields Cocoa also gives Ctrl
  letters Emacs-style meanings (Ctrl+N next line, Ctrl+K delete to end of line). The page
  still gets those keydowns.
- **Windows: Ctrl+Alt is AltGr.** On many non-US layouts Ctrl+Alt+key types a character,
  so the editor's `Mod-Alt-*` chords (code block, headings) compete with typing there
  ([Chromium keyboard_shortcuts.md](https://github.com/chromium/chromium/blob/main/docs/ui/learn/keyboard_shortcuts.md), rule 1).
  The same document says punctuation keys such as `\` move between layouts or need AltGr.
- **The MediaPlayPause key** (also mapped to pause the Scene) was not researched. Media
  keys go through the browser's media-session handling, which is a separate path.

---

## 4. Installed web apps, fullscreen and Keyboard Lock

### Chrome and Edge: an installed app in its own window

**In an installed web app's own window, Chrome reserves no shortcuts at all.** The page
gets Ctrl/Cmd+W, Ctrl/Cmd+N, Ctrl/Cmd+Shift+N and Ctrl+Tab first and can prevent every one.
If the page does not prevent a key, Chrome's normal action still runs. For example,
Ctrl+W then closes the app window.

- [Source] `BrowserCommandController::IsReservedCommandOrKey` starts with "In Apps mode, no
  keys are reserved" and returns false for `TYPE_APP` and `TYPE_APP_POPUP` windows
  ([browser_command_controller.cc](https://github.com/chromium/chromium/blob/main/chrome/browser/ui/browser_command_controller.cc)).
- [Source] `BrowserView::PreHandleKeyboardEvent`: "Let all keys fall through to a v1
  app's web content, even accelerators" for the same window types.
- [Source] Installed web app windows, including the tabbed display mode, are `TYPE_APP`
  browser windows
  ([web_app_launch_utils.cc](https://github.com/chromium/chromium/blob/main/chrome/browser/ui/web_applications/web_app_launch_utils.cc)).
- [Source] On macOS the same check decides whether a command runs before the page, so it
  applies there too.
- OS shortcuts are not affected: Alt+Tab and Win-key shortcuts on Windows, and Cmd+Tab,
  Cmd+Space and the macOS 27 Siri shortcut on Mac.
- [Inferred] Edge's installed apps use the same Chromium code. Not confirmed by Microsoft.
  **Test.**
- This is from reading the code. It has not been run in an installed app here. **Test**
  in Chrome and Edge, on Windows and macOS.

### Chrome and Edge: a normal tab in fullscreen

- [Source] When the browser window is fullscreen, "all commands except for IDC_FULLSCREEN
  and IDC_EXIT should be delivered to the web page" (same function, citing
  crbug.com/40501396). On macOS this applies only while the toolbar is hidden.
  So a tab made fullscreen with `element.requestFullscreen()` gets Ctrl+W, Ctrl+N and
  Ctrl+Tab first even without Keyboard Lock.

### The Keyboard Lock API (`navigator.keyboard.lock()`)

- [Compat] Chrome 68+, Edge 79+, Opera 55+. **Not** in Firefox, Safari or Safari on iOS/iPadOS
  ([caniuse](https://caniuse.com/mdn-api_keyboard_lock)).
- [Spec] "The Keyboard Lock API is only valid when the a JavaScript-initiated fullscreen is
  active". No lock processing happens in F11 fullscreen (§4.2). A browser does not have to
  be able to override every OS key combination. On Windows, Ctrl+Alt+Delete is never
  available. Holding Escape for more than 2 seconds must exit (§7)
  ([Keyboard Lock, WICG draft report, 6 October 2021](https://wicg.github.io/keyboard-lock/)).
- [Source] Chrome locks only if `web_contents->IsFullscreen()` is true. There is no
  exception for installed apps, so **an installed app still needs fullscreen for Keyboard
  Lock**. Chrome's hold-Escape time is 1.5 s (`kHoldEscapeTime`). A permission prompt for
  Keyboard Lock exists behind `kKeyboardLockPrompt`, which is off by default
  ([keyboard_lock_controller.cc](https://github.com/chromium/chromium/blob/main/chrome/browser/ui/exclusive_access/keyboard_lock_controller.cc),
  [permissions/features.cc](https://github.com/chromium/chromium/blob/main/components/permissions/features.cc)).
- [Compat] MDN: secure context (HTTPS) only. Needs transient user activation. Throws
  `InvalidStateError` outside an active top-level document. Can capture "only … keys that
  are granted access by the underlying operating system"
  ([MDN Keyboard.lock()](https://developer.mozilla.org/en-US/docs/Web/API/Keyboard/lock)).
- What it adds over plain fullscreen in Chrome: system keys such as Alt+Tab and the Windows
  key, plus Escape. Chrome already passes its own reserved shortcuts to a fullscreen
  page (above).

### `requestFullscreen({ keyboardLock: "browser" })`

This is a newer, separate option proposed for the Fullscreen spec
([whatwg/fullscreen#232](https://github.com/whatwg/fullscreen/pull/232)). It is not
`navigator.keyboard.lock()`.

- **Firefox 151+** (released 2026-05-19). [Vendor] "some formerly-reserved browser hotkeys
  can now be intercepted and their default action prevented"; Escape needs a long press
  ([Firefox 151 for developers](https://developer.mozilla.org/en-US/docs/Mozilla/Firefox/Releases/151)).
  [Source] With the lock on, every `reserved="true"` key goes to the page except the
  fullscreen-exit key (`KeyboardLockEnabledAndIsReservedKey` in GlobalKeyListener.cpp), and
  the Ctrl+Tab switcher waits for the page's answer (`KeyboardLockUtils.sys.mjs`). The
  long press is 1500 ms. The pref `dom.fullscreen.keyboard_lock.enabled` is on everywhere
  except Android ([StaticPrefList.yaml](https://github.com/mozilla-firefox/firefox/blob/main/modules/libpref/init/StaticPrefList.yaml)).
- **Safari 26.4+ on macOS** (2026-03-24). [Vendor] `element.requestFullscreen({ keyboardLock: "browser" })`;
  to leave fullscreen the user holds Escape for 1.5 s. The lock ends when the user leaves
  fullscreen or switches tab. HTTPS only
  ([WebKit Features for Safari 26.4](https://webkit.org/blog/17862/webkit-features-for-safari-26-4/)).
  Which Safari shortcuts it frees is not listed. **Test.**
- [Compat] **Not** in Chrome or Edge, and **not** in Safari on iOS/iPadOS
  ([caniuse](https://caniuse.com/mdn-api_element_requestfullscreen_options_parameter_keyboardlock_option)).

### iPad: a site added to the Home Screen

- No Apple or WebKit source was found on which key commands a Home Screen web app has.
  It runs without Safari's tab bar, so Safari's tab shortcuts may not be registered there,
  but this is not documented. **Test.**
- [Vendor] The system shortcuts still apply, including Cmd+W "Close a window" on iPadOS
  26 and later ([Learn iPad keyboard shortcuts](https://support.apple.com/102393)).
- [Compat] No Keyboard Lock of either kind on iOS/iPadOS, so a Home Screen app cannot ask
  for more keys.

### Not covered

- Safari's own installed web apps on macOS ("Add to Dock"). Not researched. **Test.**
- Firefox has no installed-app window on macOS. Its Windows web-app feature was not
  researched.

---

## 5. What only a device test can settle

1. **Safari on macOS 27**: whether the page gets Cmd+W, Cmd+N, Cmd+T and Ctrl+Tab (2016
   says no), and whether `preventDefault()` stops Cmd+Shift+N, Cmd+1–9, Cmd+,, Cmd+=/−/0,
   Cmd+Shift+P, Cmd+Shift+H, Cmd+Y and the editor chords.
2. **Safari on iPadOS 27 with a hardware keyboard**: every row. The 2019 WebKit change makes
   Cmd+F preventable. Nothing documents Cmd+W (now also an iPadOS window command), Cmd+T,
   Cmd+N, Ctrl+Tab or Cmd+1–9.
3. **iPad Home Screen web app**: which of the above change when there is no Safari tab bar.
4. **Chrome and Edge installed apps** on Windows and macOS: confirm the "no reserved keys"
   reading of the code, including Ctrl+Tab and Cmd+W on Mac.
5. **Firefox on macOS**: whether Cmd+, goes to the page first or to the native menu.
6. **macOS 27**: whether Cmd+Shift+Space reaches a page when Siri AI is off, and whether
   Ctrl+1–9 is bound to Spaces on a default install.

A quick test page needs only a capturing `keydown` listener on `window` that logs
`e.key`, `e.code` and the modifiers, then calls `preventDefault()`. Open it in each
browser and press each shortcut.

---

## Sources

**Chromium** (read on `main`, 2026-12-04)

- [chrome/browser/ui/accelerator_table.cc](https://github.com/chromium/chromium/blob/main/chrome/browser/ui/accelerator_table.cc): Windows/Linux key table, `kReservedCommandIds`
- [chrome/browser/ui/browser_command_controller.cc](https://github.com/chromium/chromium/blob/main/chrome/browser/ui/browser_command_controller.cc): `IsReservedCommandOrKey` (apps, fullscreen)
- [chrome/browser/ui/views/frame/browser_view.cc](https://github.com/chromium/chromium/blob/main/chrome/browser/ui/views/frame/browser_view.cc): `PreHandleKeyboardEvent`
- [chrome/browser/ui/cocoa/accelerators_cocoa.mm](https://github.com/chromium/chromium/blob/main/chrome/browser/ui/cocoa/accelerators_cocoa.mm) and [chrome/browser/global_keyboard_shortcuts_mac.mm](https://github.com/chromium/chromium/blob/main/chrome/browser/global_keyboard_shortcuts_mac.mm): macOS key tables
- [chrome/browser/ui/cocoa/chrome_command_dispatcher_delegate.mm](https://github.com/chromium/chromium/blob/main/chrome/browser/ui/cocoa/chrome_command_dispatcher_delegate.mm), [chrome/browser/ui/views/frame/browser_native_widget_mac.mm](https://github.com/chromium/chromium/blob/main/chrome/browser/ui/views/frame/browser_native_widget_mac.mm): macOS order of handling
- [chrome/browser/ui/web_applications/web_app_launch_utils.cc](https://github.com/chromium/chromium/blob/main/chrome/browser/ui/web_applications/web_app_launch_utils.cc): installed apps are `TYPE_APP`
- [chrome/browser/ui/exclusive_access/keyboard_lock_controller.cc](https://github.com/chromium/chromium/blob/main/chrome/browser/ui/exclusive_access/keyboard_lock_controller.cc), [components/permissions/features.cc](https://github.com/chromium/chromium/blob/main/components/permissions/features.cc): Keyboard Lock
- [docs/mac/about_hotkeys_and_keycodes.md](https://github.com/chromium/chromium/blob/main/docs/mac/about_hotkeys_and_keycodes.md), [docs/ui/learn/keyboard_shortcuts.md](https://github.com/chromium/chromium/blob/main/docs/ui/learn/keyboard_shortcuts.md): Chromium's own docs

**Firefox** (read on `main`, 2026-12-04)

- [browser/base/content/browser-sets.inc.xhtml](https://github.com/mozilla-firefox/firefox/blob/main/browser/base/content/browser-sets.inc.xhtml) and [browser/locales/en-US/browser/browserSets.ftl](https://github.com/mozilla-firefox/firefox/blob/main/browser/locales/en-US/browser/browserSets.ftl): key table and `reserved` flags
- [dom/events/GlobalKeyListener.cpp](https://github.com/mozilla-firefox/firefox/blob/main/dom/events/GlobalKeyListener.cpp), [widget/BasicEvents.h](https://github.com/mozilla-firefox/firefox/blob/main/widget/BasicEvents.h): what "reserved" does
- [browser/components/tabbrowser/content/browser-ctrlTab.mjs](https://github.com/mozilla-firefox/firefox/blob/main/browser/components/tabbrowser/content/browser-ctrlTab.mjs), [toolkit/modules/ShortcutUtils.sys.mjs](https://github.com/mozilla-firefox/firefox/blob/main/toolkit/modules/ShortcutUtils.sys.mjs), [toolkit/modules/KeyboardLockUtils.sys.mjs](https://github.com/mozilla-firefox/firefox/blob/main/toolkit/modules/KeyboardLockUtils.sys.mjs): Ctrl+Tab
- [dom/webidl/Element.webidl](https://github.com/mozilla-firefox/firefox/blob/main/dom/webidl/Element.webidl), [modules/libpref/init/StaticPrefList.yaml](https://github.com/mozilla-firefox/firefox/blob/main/modules/libpref/init/StaticPrefList.yaml), [browser/app/profile/firefox.js](https://github.com/mozilla-firefox/firefox/blob/main/browser/app/profile/firefox.js): fullscreen keyboard lock and the shortcuts permission
- [Firefox 151 for developers](https://developer.mozilla.org/en-US/docs/Mozilla/Firefox/Releases/151) (MDN, Mozilla)

**WebKit and Apple**

- [Source/WebKit/UIProcess/mac/WebViewImpl.mm](https://github.com/WebKit/WebKit/blob/main/Source/WebKit/UIProcess/mac/WebViewImpl.mm): `performKeyEquivalent`
- [WebKit bug 192897](https://bugs.webkit.org/show_bug.cgi?id=192897) and [bug 191768](https://bugs.webkit.org/show_bug.cgi?id=191768): iOS app key commands and `preventDefault`
- [WebKit Features for Safari 26.4](https://webkit.org/blog/17862/webkit-features-for-safari-26-4/): Keyboard Lock
- [Safari keyboard and other shortcuts (Mac)](https://support.apple.com/guide/safari/keyboard-and-other-shortcuts-cpsh003/mac)
- [Mac keyboard shortcuts](https://support.apple.com/102650)
- [Learn iPad keyboard shortcuts](https://support.apple.com/102393)

**Microsoft**

- [Microsoft Edge keyboard shortcuts](https://support.microsoft.com/en-us/help/4531783/microsoft-edge-keyboard-shortcuts)
- [VS Code for the Web](https://code.visualstudio.com/docs/setup/vscode-web): notes that ⇧⌘P / Ctrl+Shift+P "is reserved in Firefox" and that Cmd/Ctrl+W and Cmd/Ctrl+N go to the browser

**Specs and compat data**

- [Keyboard Lock (WICG)](https://wicg.github.io/keyboard-lock/)
- [whatwg/fullscreen#232](https://github.com/whatwg/fullscreen/pull/232): the `keyboardLock` option
- [w3c/uievents#65](https://lists.w3.org/Archives/Public/public-webapps-github/2016Jan/0255.html): Masayuki Nakano's 2016 survey of reserved keys
- [MDN Keyboard.lock()](https://developer.mozilla.org/en-US/docs/Web/API/Keyboard/lock)
- caniuse: [Keyboard.lock()](https://caniuse.com/mdn-api_keyboard_lock), [requestFullscreen keyboardLock option](https://caniuse.com/mdn-api_element_requestfullscreen_options_parameter_keyboardlock_option)

**Developer reports**

- [Overriding default browser shortcuts with JavaScript](https://www.robin-drexler.com/2015/07/07/overriding-default-browser-shortcuts) (2015, Safari 8)
