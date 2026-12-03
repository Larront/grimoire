// PROTOTYPE — throwaway. Shared in-memory state for the iPad layout variants:
// what is open, which scene is playing, the simulated on-screen keyboard and the
// one context menu. Variants own their layout; this is only the content they show.

import { scenes, tree, type Entry } from "./data";

export type MenuItem = { label: string; danger?: boolean; run?: () => void };
export type Menu = { x: number; y: number; title: string; items: MenuItem[] } | null;

class Proto {
  /** Pane contents by slot. `right` is null when not split. */
  left = $state<string>("Start Here.md");
  right = $state<string | null>(null);
  focus = $state<"left" | "right">("left");
  history = $state<string[]>([]);

  playing = $state<number | null>(null);
  paused = $state(false);

  menu = $state<Menu>(null);
  toast = $state<string | null>(null);
  tree = $state<Entry[]>(structuredClone(tree));

  /** Window size. A phone is told apart by its short side, not its width: an
   *  iPad mini in portrait is 744px wide and is still an iPad. */
  w = $state(typeof window === "undefined" ? 1180 : window.innerWidth);
  h = $state(typeof window === "undefined" ? 820 : window.innerHeight);
  get phone() {
    return Math.min(this.w, this.h) < 600;
  }

  /** Finger or mouse. The parts size for this, not for the screen: a desktop
   *  browser gets today's density, an iPad gets 44px targets and ⋯ in place of
   *  hover. `?input=` overrides it, so the device frames can say which they are. */
  touch = $state(typeof window === "undefined" ? true : window.matchMedia("(pointer: coarse)").matches);

  /** Simulated on-screen keyboard, for testing in a desktop browser. */
  simulateKeyboard = $state(true);
  editing = $state(false);
  realKeyboard = $state(0);

  get keyboardHeight() {
    if (!this.editing) return 0;
    if (this.realKeyboard > 0) return this.realKeyboard;
    if (!this.simulateKeyboard || typeof window === "undefined") return 0;
    // An iPad's keyboard takes about 40% of a landscape screen, half of a portrait one.
    return Math.round(window.innerHeight * (window.innerWidth > window.innerHeight ? 0.42 : 0.33));
  }

  open(path: string, where: "left" | "right" = this.focus) {
    const current = where === "left" ? this.left : this.right;
    if (current && current !== path) this.history.push(current);
    if (where === "left") this.left = path;
    else this.right = path;
    this.focus = where;
    this.menu = null;
  }

  back() {
    const prev = this.history.pop();
    if (prev) {
      if (this.focus === "left") this.left = prev;
      else this.right = prev;
    }
  }

  play(id: number) {
    if (this.playing === id) this.paused = !this.paused;
    else {
      this.playing = id;
      this.paused = false;
      this.say(`Crossfading to ${scenes.find((s) => s.id === id)?.name}`);
    }
  }

  playByName(name: string) {
    const s = scenes.find((s) => s.name === name);
    if (s) this.play(s.id);
  }

  stop() {
    this.playing = null;
    this.paused = false;
  }

  get scene() {
    return scenes.find((s) => s.id === this.playing) ?? null;
  }

  say(msg: string) {
    this.toast = msg;
    setTimeout(() => {
      if (this.toast === msg) this.toast = null;
    }, 1800);
  }

  /** Move an entry into a folder (or the root), as a drag in the Files tree would. */
  move(path: string, folder: string | null) {
    let moved: Entry | null = null;
    const pluck = (list: Entry[]): Entry[] =>
      list.filter((e) => {
        if (e.path === path) {
          moved = e;
          return false;
        }
        if (e.kind === "folder") e.children = pluck(e.children);
        return true;
      });
    const next = pluck(this.tree);
    if (!moved) return;
    if (folder === null) next.push(moved);
    else {
      const f = next.find((e) => e.kind === "folder" && e.path === folder);
      if (f && f.kind === "folder") f.children.push(moved);
    }
    this.tree = next;
    this.say(`Moved “${(moved as Entry).name}” to ${folder ?? "the top level"}`);
  }

  menuFor(e: Entry, x: number, y: number) {
    const items: MenuItem[] = [];
    if (e.kind !== "folder") {
      items.push({ label: "Open", run: () => this.open(e.path) });
      items.push({ label: "Open beside", run: () => this.open(e.path, "right") });
    } else {
      items.push({ label: "New note here", run: () => this.say("New note (stub)") });
      items.push({ label: "New folder here", run: () => this.say("New folder (stub)") });
    }
    items.push({ label: "Rename", run: () => this.say("Rename inline (stub)") });
    items.push({ label: "Move to…", run: () => this.say("Folder picker (stub) — or drag it") });
    if (e.kind === "note") items.push({ label: "Copy link", run: () => this.say("Copied [[link]]") });
    items.push({ label: "Delete", danger: true, run: () => this.say(`Deleted “${e.name}” — Undo`) });
    this.menu = { x, y, title: e.name, items };
  }
}

export const proto = new Proto();

if (typeof window !== "undefined") {
  window.addEventListener("resize", () => {
    proto.w = window.innerWidth;
    proto.h = window.innerHeight;
  });
}

if (typeof window !== "undefined" && window.visualViewport) {
  // On a real iPad the keyboard shrinks the visual viewport, not the layout one.
  const vv = window.visualViewport;
  const sync = () => {
    const gap = window.innerHeight - vv.height;
    proto.realKeyboard = gap > 120 ? gap : 0;
  };
  vv.addEventListener("resize", sync);
}
