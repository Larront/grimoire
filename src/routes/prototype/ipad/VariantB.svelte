<script lang="ts" module>
  export const name = "One thing at a time";
</script>

<script lang="ts">
  // PROTOTYPE — throwaway. Variant B: shaped like an iPad app (Notes, Files) rather
  // than a desktop window. One pane, no tabs: back goes back, and a swipe in from
  // the left edge does too. The sidebar is a list of big rows beside the content in
  // landscape and over it in portrait. Details slides over from the right. The
  // playing scene is a bar along the bottom; tap it for every scene as tiles.
  import { ChevronLeft, ChevronUp, Ellipsis, Info, Music, PanelLeft, Pause, Play, Search, Settings, Square } from "@lucide/svelte";
  import Content from "./Content.svelte";
  import DetailsBody from "./DetailsBody.svelte";
  import SceneTiles from "./SceneTiles.svelte";
  import TouchTree from "./TouchTree.svelte";
  import { titleOf } from "./data";
  import { proto } from "./proto.svelte";

  let width = $state(1180);
  const wide = $derived(width >= 1024);
  let sidebar = $state(true);
  let details = $state(false);
  let scenesSheet = $state(false);

  // The sidebar overlays in portrait, so it closes once something is chosen.
  $effect(() => {
    void proto.left;
    if (!wide) sidebar = false;
  });

  // Swipe in from the left edge: back.
  let edge: { x: number; y: number } | null = null;
  function edgeDown(e: PointerEvent) {
    edge = e.pointerType !== "mouse" && e.clientX < 24 ? { x: e.clientX, y: e.clientY } : null;
  }
  function edgeUp(e: PointerEvent) {
    if (edge && e.clientX - edge.x > 80 && Math.abs(e.clientY - edge.y) < 60) proto.back();
    edge = null;
  }
</script>

<svelte:window bind:innerWidth={width} />

<div class="flex h-full bg-background text-foreground" onpointerdown={edgeDown} onpointerup={edgeUp}>
  {#if sidebar}
    {#if !wide}
      <button class="fixed inset-0 z-20 bg-scrim" aria-label="Close sidebar" onclick={() => (sidebar = false)}></button>
    {/if}
    <aside
      class="flex w-[320px] shrink-0 flex-col bg-background-subtle {wide
        ? 'border-r border-background-border'
        : 'fixed inset-y-0 left-0 z-30 max-w-[88vw] shadow-float'}"
    >
      <div class="flex h-14 items-center justify-between px-4">
        <span class="font-heading text-[22px]">Ashfen Vale</span>
        <button class="grid size-11 place-items-center text-foreground-muted" aria-label="Settings"><Settings size={20} /></button>
      </div>
      <button class="mx-4 mb-3 flex h-11 items-center gap-2 rounded-md bg-background px-3 text-foreground-muted">
        <Search size={18} /> Search
      </button>
      <div class="flex-1 overflow-y-auto px-3 pb-24">
        <div class="mt-2 mb-1 px-2 text-[13px] font-semibold text-foreground-muted">Files</div>
        <div class="rounded-md bg-background px-1"><TouchTree entries={proto.tree} rowHeight={48} /></div>
        <div class="mt-5 mb-1 px-2 text-[13px] font-semibold text-foreground-muted">Scenes</div>
        <button class="flex h-12 w-full items-center gap-3 rounded-md bg-background px-3" onclick={() => proto.open("scenes")}>
          <Music size={18} class="text-foreground-muted" /> All Scenes
        </button>
      </div>
    </aside>
  {/if}

  <main class="relative flex min-w-0 flex-1 flex-col">
    <!-- One navigation bar: where you are, how to get back, what you can do here. -->
    <header class="flex h-14 shrink-0 items-center gap-1 border-b border-background-border px-2">
      <button class="grid size-11 place-items-center" aria-label="Sidebar" onclick={() => (sidebar = !sidebar)}><PanelLeft size={22} /></button>
      <button class="grid size-11 place-items-center disabled:opacity-30" aria-label="Back" disabled={!proto.history.length} onclick={() => proto.back()}>
        <ChevronLeft size={24} />
      </button>
      <div class="min-w-0 flex-1 truncate text-center font-heading text-[17px]">{titleOf(proto.left)}</div>
      <button class="grid size-11 place-items-center {details ? 'text-primary' : ''}" aria-label="Details" onclick={() => (details = !details)}>
        <Info size={22} />
      </button>
      <button
        class="grid size-11 place-items-center"
        aria-label="More"
        onclick={(e) => {
          const r = (e.currentTarget as HTMLElement).getBoundingClientRect();
          proto.menu = {
            x: r.left - 200,
            y: r.bottom,
            title: titleOf(proto.left),
            items: [{ label: "Rename" }, { label: "Move to…" }, { label: "Copy link" }, { label: "Delete", danger: true }],
          };
        }}><Ellipsis size={22} /></button
      >
    </header>

    <div class="min-h-0 flex-1"><Content path={proto.left} /></div>

    {#if proto.scene && proto.keyboardHeight === 0}
      <!-- Now playing, along the bottom like Music's mini player. -->
      <div class="absolute inset-x-3 bottom-3 z-10 mx-auto flex h-14 max-w-xl items-center gap-1 rounded-lg bg-background-elevated pr-1 pl-2 shadow-float">
        <button class="flex min-w-0 flex-1 items-center gap-3 self-stretch px-2 text-left" onclick={() => (scenesSheet = true)}>
          <span class="size-8 shrink-0 rounded-sm" style="background:{proto.scene.color}"></span>
          <span class="min-w-0 flex-1 truncate font-heading text-[16px]">{proto.scene.name}</span>
          <ChevronUp size={18} class="text-foreground-muted" />
        </button>
        <button class="grid size-11 place-items-center" aria-label="Pause" onclick={() => proto.play(proto.playing!)}>
          {#if proto.paused}<Play size={22} />{:else}<Pause size={22} />{/if}
        </button>
        <button class="grid size-11 place-items-center" aria-label="Stop" onclick={() => proto.stop()}><Square size={20} /></button>
      </div>
    {:else if proto.keyboardHeight === 0}
      <button
        class="absolute right-4 bottom-4 z-10 flex h-12 items-center gap-2 rounded-full bg-background-elevated px-4 shadow-float"
        onclick={() => (scenesSheet = true)}><Music size={18} /> Scenes</button
      >
    {/if}

    {#if details}
      <button class="fixed inset-0 z-20 bg-scrim" aria-label="Close details" onclick={() => (details = false)}></button>
      <aside
        class="fixed z-30 overflow-y-auto bg-background-subtle shadow-float {proto.phone
          ? 'inset-x-0 bottom-0 max-h-[70vh] rounded-t-lg'
          : 'top-2 right-2 bottom-2 w-[340px] rounded-lg'}"
      >
        <DetailsBody path={proto.left} />
      </aside>
    {/if}

    {#if scenesSheet}
      <button class="fixed inset-0 z-20 bg-scrim" aria-label="Close scenes" onclick={() => (scenesSheet = false)}></button>
      <div class="fixed inset-x-0 bottom-0 z-30 mx-auto max-h-[75vh] max-w-3xl overflow-y-auto rounded-t-xl bg-background-subtle p-5 shadow-float">
        <div class="mx-auto mb-4 h-1.5 w-10 rounded-full bg-foreground-faint"></div>
        <div class="mb-3 font-heading text-[20px]">Scenes</div>
        <SceneTiles size="lg" />
      </div>
    {/if}
  </main>
</div>
