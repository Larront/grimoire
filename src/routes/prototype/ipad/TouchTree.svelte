<script lang="ts">
  // PROTOTYPE — throwaway. The Files tree by touch: tap opens, long-press raises the
  // row's menu (what right-click does on desktop), long-press then drag moves it
  // into a folder. `trailing` shows an always-visible ⋯ in place of hover controls.
  import { ChevronRight, Ellipsis, FileText, Folder, FileType, Map as MapIcon } from "@lucide/svelte";
  import type { Entry } from "./data";
  import { longpress } from "./gestures";
  import { proto } from "./proto.svelte";
  import TouchTree from "./TouchTree.svelte";

  let {
    entries,
    rowHeight = 44,
    trailing = false,
    depth = 0,
    onopen = (p: string) => proto.open(p),
  }: {
    entries: Entry[];
    rowHeight?: number;
    trailing?: boolean;
    depth?: number;
    onopen?: (path: string) => void;
  } = $props();

  let expanded = $state<Record<string, boolean>>({ Characters: true });

  // With a mouse, today's desktop density and the ⋯ back behind hover.
  const height = $derived(proto.touch ? rowHeight : 32);

  function drop(e: Entry, target: Element | null) {
    if (!target) return;
    const folder = target.getAttribute("data-drop");
    proto.move(e.path, folder === "" ? null : folder);
  }
</script>

<ul class="select-none" style="-webkit-touch-callout: none">
  {#each entries as e (e.path)}
    {@const open = expanded[e.path]}
    {@const active = e.path === proto.left || e.path === proto.right}
    <li>
      <div
        class="group flex items-center gap-2 rounded-sm pr-1 text-foreground active:bg-hover-overlay
          {proto.touch ? 'text-[15px]' : 'text-[14px] hover:bg-hover-overlay'}
          {active ? 'bg-primary-subtle' : ''}"
        style="height: {height}px; padding-left: {8 + depth * 16}px; touch-action: manipulation"
        data-drop={e.kind === "folder" ? e.path : undefined}
        use:longpress={{
          onhold: (x, y) => proto.menuFor(e, x, y),
          ondrop: (t) => drop(e, t),
        }}
      >
        <button
          class="flex min-w-0 flex-1 items-center gap-2 self-stretch text-left"
          onclick={() => (e.kind === "folder" ? (expanded[e.path] = !open) : onopen(e.path))}
        >
          {#if e.kind === "folder"}
            <ChevronRight size={16} class="shrink-0 text-foreground-muted transition-transform {open ? 'rotate-90' : ''}" />
            <Folder size={18} class="shrink-0 text-foreground-muted" />
          {:else if e.kind === "map"}
            <MapIcon size={18} class="ml-6 shrink-0 text-foreground-muted" />
          {:else if e.kind === "pdf"}
            <FileType size={18} class="ml-6 shrink-0 text-foreground-muted" />
          {:else}
            <FileText size={18} class="ml-6 shrink-0 text-foreground-muted" />
          {/if}
          <span class="truncate">{e.name}</span>
        </button>
        {#if trailing}
          <button
            class="grid shrink-0 place-items-center rounded-sm text-foreground-muted active:bg-hover-overlay
              {proto.touch ? 'size-9' : 'size-6 opacity-0 group-hover:opacity-100'}"
            aria-label="More for {e.name}"
            onclick={(ev) => {
              const r = (ev.currentTarget as HTMLElement).getBoundingClientRect();
              proto.menuFor(e, r.left, r.bottom);
            }}
          >
            <Ellipsis size={18} />
          </button>
        {/if}
      </div>
      {#if e.kind === "folder" && open}
        <TouchTree entries={e.children} {rowHeight} {trailing} depth={depth + 1} {onopen} />
      {/if}
    </li>
  {/each}
  {#if depth === 0}
    <li class="h-10" data-drop=""></li>
  {/if}
</ul>
