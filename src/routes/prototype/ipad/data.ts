// PROTOTYPE — throwaway. Ticket: "iPad touch layout" on the web-edition map (#242).
// The Sample Ledger's real notes, read raw from src-tauri/sample-world, plus the
// sample.rs scenes and pins copied by hand. Nothing here reaches the backend.

// The images are copies: Vite will not serve files out of src-tauri.
import mapUrl from "./assets/ashfen-region.webp?url";
import miraUrl from "./assets/mira-ashvale.png?url";
import keepUrl from "./assets/the-ember-keep.png?url";

const raw = import.meta.glob("../../../../src-tauri/sample-world/**/*.md", {
  query: "?raw",
  import: "default",
  eager: true,
}) as Record<string, string>;

export type Entry =
  | { kind: "folder"; name: string; path: string; children: Entry[] }
  | { kind: "note"; name: string; path: string }
  | { kind: "map"; name: string; path: string }
  | { kind: "pdf"; name: string; path: string };

export const notes: Record<string, string> = {};
for (const [file, text] of Object.entries(raw)) {
  const path = file.split("sample-world/")[1];
  notes[path] = text;
}

const folders = ["Characters", "Encounters", "Locations", "Lore", "Maps", "Sessions"];

export const tree: Entry[] = [
  ...folders.map((f): Entry => {
    const children: Entry[] = Object.keys(notes)
      .filter((p) => p.startsWith(f + "/"))
      .sort()
      .map((p) => ({ kind: "note", name: p.slice(f.length + 1, -3), path: p }));
    if (f === "Maps") children.push({ kind: "map", name: "Ashfen Region", path: "map:ashfen" });
    if (f === "Encounters")
      children.push({ kind: "pdf", name: "The Shadow in the Hall.pdf", path: "pdf:shadow" });
    return { kind: "folder", name: f, path: f, children };
  }),
  { kind: "note", name: "Start Here", path: "Start Here.md" },
  { kind: "note", name: "The Ashfen Chronicle", path: "The Ashfen Chronicle.md" },
];

export type Scene = { id: number; name: string; color: string; tracks: string[]; fav: boolean };
export const scenes: Scene[] = [
  { id: 1, name: "Boss Battle", color: "#c2483d", tracks: ["Final Battle of the Dark Wizards", "Heavy Rain"], fav: true },
  { id: 2, name: "Town Market", color: "#c49a3c", tracks: ["Folk Round", "Crowd Noise"], fav: true },
  // Two more so a scene switcher has something to switch between.
  { id: 3, name: "Marsh at Night", color: "#5c9e6e", tracks: ["Frogs", "Wind in Reeds"], fav: false },
  { id: 4, name: "The Sealed Library", color: "#9b6bbf", tracks: ["Low Drone", "Dripping Stone"], fav: false },
];

export const map = {
  url: mapUrl,
  pins: [
    { id: 1, x: 0.723, y: 0.286, title: "The Ember Keep", note: "Locations/The Ember Keep.md" },
    { id: 2, x: 0.397, y: 0.788, title: "Thornhaven Village", note: "Locations/Thornhaven Village.md" },
    { id: 3, x: 0.682, y: 0.447, title: "Mira's Camp", note: "Characters/Mira Ashvale.md" },
  ],
};

export function titleOf(path: string): string {
  if (path === "map:ashfen") return "Ashfen Region";
  if (path === "pdf:shadow") return "The Shadow in the Hall.pdf";
  if (path === "scenes") return "All Scenes";
  return path.split("/").pop()!.replace(/\.md$/, "");
}

const images: Record<string, string> = {
  ".grimoire/images/mira-ashvale.png": miraUrl,
  ".grimoire/images/the-ember-keep.png": keepUrl,
};

/** Just enough Markdown for the sample notes to read like notes. */
export function render(md: string): string {
  const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;");
  const inline = (s: string) =>
    esc(s)
      .replace(/\[\[([^\]|]+?)(?:\|([^\]]+))?\]\]/g, (_, p, label) => {
        const t = label ?? p.split("/").pop().replace(/\.md$/, "");
        return `<a class="wikilink" data-path="${p}">${t}</a>`;
      })
      .replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>")
      .replace(/\*(.+?)\*/g, "<em>$1</em>");
  const body = md.replace(/^---[\s\S]*?---\n/, "");
  const out: string[] = [];
  const lines = body.split("\n");
  let list = false;
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (line.startsWith("```")) {
      const kind = line.slice(3).trim();
      const block: string[] = [];
      while (++i < lines.length && !lines[i].startsWith("```")) block.push(lines[i]);
      if (kind === "scene") {
        const name = block.find((l) => l.startsWith("# "))?.slice(2) ?? "Scene";
        out.push(`<div class="proto-block" data-scene="${name}">♪ ${name} <span>tap to play</span></div>`);
      } else if (kind === "infobox") {
        const img = block.find((l) => l.startsWith("!["))?.match(/\((.+)\)/)?.[1];
        const rows = block.filter((l) => l.includes(": ") && !l.startsWith("!"));
        out.push(
          `<aside class="proto-infobox">${img && images[img] ? `<img src="${images[img]}" alt="">` : ""}` +
            rows.map((r) => { const [k, ...v] = r.split(": "); return `<div><b>${esc(k)}</b> ${inline(v.join(": "))}</div>`; }).join("") +
            `</aside>`,
        );
      } else {
        out.push(`<div class="proto-block">${kind || "block"} block</div>`);
      }
      continue;
    }
    if (/^\s*[-*] /.test(line)) {
      if (!list) out.push("<ul>");
      list = true;
      out.push(`<li>${inline(line.replace(/^\s*[-*] /, ""))}</li>`);
      continue;
    }
    if (list) { out.push("</ul>"); list = false; }
    if (line.startsWith("### ")) out.push(`<h3>${inline(line.slice(4))}</h3>`);
    else if (line.startsWith("## ")) out.push(`<h2>${inline(line.slice(3))}</h2>`);
    else if (line.startsWith("# ")) out.push(`<h2>${inline(line.slice(2))}</h2>`);
    else if (line.trim()) out.push(`<p>${inline(line)}</p>`);
  }
  if (list) out.push("</ul>");
  return out.join("\n");
}
