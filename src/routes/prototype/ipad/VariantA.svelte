<script lang="ts" module>
  export const name = "Desktop, made touchable";
</script>

<script lang="ts">
  // PROTOTYPE — throwaway. Variant A: today's shell, unchanged in shape. Docked
  // sidebar (a sheet below 1024px), tab bar, split panes, Details Pane as a docked
  // rail. Touch changes only the parts: 44px rows, an always-visible ⋯ wherever
  // hover used to reveal controls, long-press for the right-click menu, and the
  // mini player kept in the sidebar's footer. With a mouse (`proto.touch` off) it
  // is today's density, so a desktop browser looks like the desktop app.
  import { Columns2, FileText, PanelLeft, PanelRight, Plus, Search, Settings, X, Pause, Play, Square } from "@lucide/svelte";
  import Content from "./Content.svelte";
  import DetailsBody from "./DetailsBody.svelte";
  import SceneTiles from "./SceneTiles.svelte";
  import TouchTree from "./TouchTree.svelte";
  import { titleOf } from "./data";
  import { proto } from "./proto.svelte";

  let width = $state(1180);
  let sidebar = $state(true);
  let details = $state(false);
  const docked = $derived(width >= 1024);
  const phone = $derived(proto.phone);
  let tabs = $state<string[]>(["Start Here.md", "map:ashfen"]);

  $effect(() => {
    if (!tabs.includes(proto.left)) tabs.push(proto.left);
  });
  $effect(() => {
    // The sheet sidebar gets out of the way once something is chosen.
    void proto.left;
    if (!docked) sidebar = false;
  });
</script>

<svelte:window bind:innerWidth={width} />

<div class="flex h-full bg-background text-foreground">
  {#if sidebar}
    {#if !docked}
      <button class="fixed inset-0 z-20 bg-scrim" aria-label="Close sidebar" onclick={() => (sidebar = false)}></button>
    {/if}
    <aside
      class="flex w-[300px] shrink-0 flex-col border-r border-background-border bg-background-subtle
        {docked ? '' : 'fixed inset-y-0 left-0 z-30 shadow-float'} {phone ? 'w-[86vw]' : ''}"
    >
      <div class="px-4 pt-4 pb-3 text-center font-heading text-[28px] text-primary">Grimoire</div>
      <button class="mx-3 mb-3 flex h-11 items-center gap-2 rounded-sm bg-background px-3 text-foreground-muted">
        <Search size={18} /> Search ledger…
      </button>
      <div class="flex-1 overflow-y-auto px-2">
        <div class="flex h-10 items-center justify-between px-2 text-[13px] font-semibold text-foreground-muted">
          Files <button class="grid size-9 place-items-center" aria-label="New"><Plus size={18} /></button>
        </div>
        <TouchTree entries={proto.tree} trailing />
        <div class="mt-4 h-10 px-2 text-[13px] leading-10 font-semibold text-foreground-muted">Scenes</div>
        <div class="px-1"><SceneTiles size="sm" favouritesOnly /></div>
        <button class="mt-2 h-11 w-full rounded-sm px-3 text-left active:bg-hover-overlay" onclick={() => proto.open("scenes")}>All Scenes</button>
      </div>
      {#if proto.scene}
        <!-- Mini player: today's footer, with targets a finger can hit. -->
        <div class="flex items-center gap-1 border-t border-background-border px-3 py-2">
          <span class="min-w-0 flex-1 truncate font-heading">{proto.scene.name}</span>
          <button class="grid size-11 place-items-center" aria-label="Pause" onclick={() => proto.play(proto.playing!)}>
            {#if proto.paused}<Play size={20} />{:else}<Pause size={20} />{/if}
          </button>
          <button class="grid size-11 place-items-center" aria-label="Stop" onclick={() => proto.stop()}><Square size={18} /></button>
        </div>
      {/if}
      <div class="flex h-12 items-center border-t border-background-border px-3 text-foreground-muted">
        <span class="flex-1 truncate text-sm">Ashfen Vale (example)</span>
        <Settings size={20} />
      </div>
    </aside>
  {/if}

  <main class="flex min-w-0 flex-1 flex-col">
    <!-- Tab bar. On desktop a tab's close button shows on hover; here every tab shows it. -->
    <div class="flex shrink-0 items-center border-b border-background-border {proto.touch ? 'h-12' : 'h-10'}">
      <button class="grid size-12 place-items-center" aria-label="Toggle sidebar" onclick={() => (sidebar = !sidebar)}>
        <PanelLeft size={20} />
      </button>
      <div class="flex min-w-0 flex-1 overflow-x-auto">
        {#each tabs as t}
          <div
            class="group flex max-w-56 shrink-0 items-center gap-1 border-b-2 pl-3 text-[14px]
              {proto.touch ? 'h-12' : 'h-10'}
              {proto.left === t ? 'border-primary text-foreground' : 'border-transparent text-foreground-muted'}"
          >
            <button class="flex min-w-0 items-center gap-2" onclick={() => proto.open(t, "left")}>
              <FileText size={16} class="shrink-0" /><span class="truncate">{titleOf(t)}</span>
            </button>
            <button
              class="grid place-items-center {proto.touch
                ? 'size-9'
                : `size-6 ${proto.left === t ? '' : 'opacity-0 group-hover:opacity-100'}`}"
              aria-label="Close tab"
              onclick={() => {
                tabs = tabs.filter((x) => x !== t);
                if (proto.left === t && tabs[0]) proto.open(tabs[0], "left");
              }}><X size={14} /></button
            >
          </div>
        {/each}
      </div>
      {#if !phone}
        <button
          class="grid size-12 place-items-center {proto.right ? 'text-primary' : ''}"
          aria-label="Split"
          onclick={() => (proto.right = proto.right ? null : "map:ashfen")}><Columns2 size={20} /></button
        >
      {/if}
      <button class="grid size-12 place-items-center {details ? 'text-primary' : ''}" aria-label="Details" onclick={() => (details = !details)}>
        <PanelRight size={20} />
      </button>
    </div>

    <div class="flex min-h-0 flex-1">
      <section
        class="relative min-w-0 flex-1 {proto.right ? 'border-r border-background-border' : ''}"
        onpointerdown={() => (proto.focus = "left")}
      >
        <Content path={proto.left} onlink={(p) => proto.open(p, "left")} />
      </section>
      {#if proto.right && !phone}
        <section class="relative min-w-0 flex-1" onpointerdown={() => (proto.focus = "right")}>
          <div class="flex h-10 items-center justify-between border-b border-background-border px-3 text-sm text-foreground-muted">
            {titleOf(proto.right)}
            <button class="grid size-9 place-items-center" aria-label="Close pane" onclick={() => (proto.right = null)}><X size={16} /></button>
          </div>
          <div class="h-[calc(100%-2.5rem)]"><Content path={proto.right} onlink={(p) => proto.open(p, "right")} /></div>
        </section>
      {/if}
      {#if details}
        {#if width >= 1024 && !proto.right}
          <aside class="w-[300px] shrink-0 overflow-y-auto border-l border-background-border bg-background-subtle">
            <DetailsBody path={proto.left} />
          </aside>
        {:else}
          <button class="fixed inset-0 z-20 bg-scrim" aria-label="Close details" onclick={() => (details = false)}></button>
          <aside
            class="fixed z-30 overflow-y-auto bg-background-subtle shadow-float
              {phone ? 'inset-x-0 bottom-0 max-h-[70vh] rounded-t-lg' : 'inset-y-0 right-0 w-[320px]'}"
          >
            <DetailsBody path={proto.left} />
          </aside>
        {/if}
      {/if}
    </div>
  </main>
</div>
