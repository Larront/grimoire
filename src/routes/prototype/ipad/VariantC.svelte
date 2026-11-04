<script lang="ts" module>
  export const name = "The table dock";
</script>

<script lang="ts">
  // PROTOTYPE — throwaway. Variant C: built around live play. A column on the right
  // is always within thumb's reach, holding what a GM grabs mid-session: every
  // scene as a tile and the notes pinned for tonight, each one tap. The middle shows
  // two things side by side (a note and the map) by default. Files hide behind an
  // icon rail on the left and open as a drawer over the content. Details is the
  // dock's second tab. In portrait the dock drops to a strip along the bottom; on
  // a phone it becomes a tab bar.
  import { Columns2, FileText, Files, Info, Music, Pin, Search, Settings, Network, Square, Pause, Play, X } from "@lucide/svelte";
  import Content from "./Content.svelte";
  import DetailsBody from "./DetailsBody.svelte";
  import SceneTiles from "./SceneTiles.svelte";
  import TouchTree from "./TouchTree.svelte";
  import { scenes, titleOf } from "./data";
  import { proto } from "./proto.svelte";

  let width = $state(1180);
  const landscape = $derived(width >= 1024);
  const phone = $derived(proto.phone);
  let drawer = $state(false);
  let dockTab = $state<"table" | "details">("table");
  let phoneTab = $state<"files" | "page" | "scenes" | "details">("page");

  const pinned = $state(["Characters/Mira Ashvale.md", "Locations/The Ember Keep.md", "Encounters/The Shadow in the Hall.md", "Sessions/Session 1 — The Arrival.md"]);

  $effect(() => {
    if (landscape && proto.right === null && proto.left !== "map:ashfen") proto.right = "map:ashfen";
  });

  function openFromDock(p: string) {
    proto.open(p, "left");
    drawer = false;
    phoneTab = "page";
  }
</script>

<svelte:window bind:innerWidth={width} />

{#snippet pinnedList()}
  {#each pinned as p}
    <button
      class="flex h-11 w-full items-center gap-2 rounded-sm px-2 text-left text-[15px] active:bg-hover-overlay {proto.left === p ? 'bg-primary-subtle' : ''}"
      onclick={() => openFromDock(p)}
    >
      <FileText size={16} class="shrink-0 text-foreground-muted" /><span class="truncate">{titleOf(p)}</span>
    </button>
  {/each}
{/snippet}

{#snippet nowPlaying()}
  {#if proto.scene}
    <div class="flex items-center gap-1 rounded-md border border-primary/50 bg-background-elevated p-2">
      <span class="min-w-0 flex-1 truncate px-1 font-heading">{proto.scene.name}</span>
      <button class="grid size-11 place-items-center" aria-label="Pause" onclick={() => proto.play(proto.playing!)}>
        {#if proto.paused}<Play size={20} />{:else}<Pause size={20} />{/if}
      </button>
      <button class="grid size-11 place-items-center" aria-label="Stop" onclick={() => proto.stop()}><Square size={18} /></button>
    </div>
  {/if}
{/snippet}

{#if phone}
  <!-- Phone: the same parts, one at a time, behind a tab bar. -->
  <div class="flex h-full flex-col bg-background text-foreground">
    <div class="min-h-0 flex-1 overflow-y-auto">
      {#if phoneTab === "files"}
        <div class="p-3"><TouchTree entries={proto.tree} trailing onopen={openFromDock} /></div>
      {:else if phoneTab === "scenes"}
        <div class="space-y-3 p-3">{@render nowPlaying()}<SceneTiles size="md" /></div>
      {:else if phoneTab === "details"}
        <DetailsBody path={proto.left} />
      {:else}
        <Content path={proto.left} />
      {/if}
    </div>
    {#if proto.keyboardHeight === 0}
      <nav class="grid h-16 shrink-0 grid-cols-4 border-t border-background-border bg-background-subtle">
        {#each [{ key: "files", Icon: Files, label: "Files" }, { key: "page", Icon: FileText, label: "Page" }, { key: "scenes", Icon: Music, label: "Scenes" }, { key: "details", Icon: Info, label: "Details" }] as const as { key, Icon, label }}
          <button
            class="flex flex-col items-center justify-center gap-0.5 text-xs {phoneTab === key ? 'text-primary' : 'text-foreground-muted'}"
            onclick={() => (phoneTab = key)}><Icon size={22} />{label}</button
          >
        {/each}
      </nav>
    {/if}
  </div>
{:else}
  <div class="flex h-full bg-background text-foreground">
    <!-- Icon rail: the way to everything that is not live play. -->
    <nav class="flex w-16 shrink-0 flex-col items-center gap-1 border-r border-background-border bg-background-subtle py-3">
      <div class="mb-2 font-heading text-[22px] text-primary">G</div>
      <button class="grid size-12 place-items-center rounded-md {drawer ? 'bg-primary-subtle text-primary' : ''}" aria-label="Files" onclick={() => (drawer = !drawer)}>
        <Files size={22} />
      </button>
      <button class="grid size-12 place-items-center rounded-md" aria-label="Search"><Search size={22} /></button>
      <button class="grid size-12 place-items-center rounded-md" aria-label="Graph"><Network size={22} /></button>
      <div class="flex-1"></div>
      <button class="grid size-12 place-items-center rounded-md" aria-label="Settings"><Settings size={22} /></button>
    </nav>

    {#if drawer}
      <button class="fixed inset-0 z-20 bg-scrim" aria-label="Close files" onclick={() => (drawer = false)}></button>
      <aside class="fixed inset-y-0 left-16 z-30 w-[320px] overflow-y-auto bg-background-subtle p-2 shadow-float">
        <div class="flex h-11 items-center px-2 font-heading text-[18px]">Ashfen Vale</div>
        <TouchTree entries={proto.tree} trailing onopen={openFromDock} />
      </aside>
    {/if}

    <div class="flex min-w-0 flex-1 flex-col">
      <div class="flex min-h-0 flex-1">
        <section class="relative min-w-0 flex-1 {proto.right && landscape ? 'border-r border-background-border' : ''}">
          <div class="flex h-11 items-center gap-2 border-b border-background-border px-4 text-sm text-foreground-muted">
            <span class="flex-1 truncate">{titleOf(proto.left)}</span>
            {#if landscape}
              <button
                class="grid size-10 place-items-center {proto.right ? 'text-primary' : ''}"
                aria-label="Side by side"
                onclick={() => (proto.right = proto.right ? null : "map:ashfen")}><Columns2 size={18} /></button
              >
            {/if}
          </div>
          <div class="h-[calc(100%-2.75rem)]"><Content path={proto.left} onlink={(p) => proto.open(p, "left")} /></div>
        </section>
        {#if proto.right && landscape}
          <section class="relative min-w-0 flex-1">
            <div class="flex h-11 items-center justify-between border-b border-background-border px-4 text-sm text-foreground-muted">
              {titleOf(proto.right)}
              <button class="grid size-10 place-items-center" aria-label="Close" onclick={() => (proto.right = null)}><X size={16} /></button>
            </div>
            <div class="h-[calc(100%-2.75rem)]"><Content path={proto.right} onlink={(p) => proto.open(p, "left")} /></div>
          </section>
        {/if}
      </div>

      {#if !landscape && proto.keyboardHeight === 0}
        <!-- Portrait: the dock as a strip. Scenes and pinned notes, one tap each. -->
        <div class="shrink-0 space-y-2 border-t border-background-border bg-background-subtle p-2">
          {@render nowPlaying()}
          <div class="flex gap-2 overflow-x-auto">
            {#each scenes as s}
              <button
                class="h-12 shrink-0 rounded-md border px-4 font-heading {proto.playing === s.id ? 'border-primary' : 'border-background-border'}"
                style="background: color-mix(in srgb, {s.color} 18%, var(--background-elevated))"
                onclick={() => proto.play(s.id)}>{s.name}</button
              >
            {/each}
          </div>
          <div class="flex gap-2 overflow-x-auto">
            {#each pinned as p}
              <button class="flex h-11 shrink-0 items-center gap-1.5 rounded-full bg-background px-4 text-sm" onclick={() => openFromDock(p)}>
                <Pin size={14} />{titleOf(p)}
              </button>
            {/each}
          </div>
        </div>
      {/if}
    </div>

    {#if landscape}
      <aside class="flex w-[280px] shrink-0 flex-col border-l border-background-border bg-background-subtle">
        <div class="grid h-11 shrink-0 grid-cols-2 border-b border-background-border text-sm">
          <button class={dockTab === "table" ? "text-primary" : "text-foreground-muted"} onclick={() => (dockTab = "table")}>At the table</button>
          <button class={dockTab === "details" ? "text-primary" : "text-foreground-muted"} onclick={() => (dockTab = "details")}>Details</button>
        </div>
        <div class="flex-1 space-y-4 overflow-y-auto p-3">
          {#if dockTab === "table"}
            {@render nowPlaying()}
            <div>
              <div class="mb-2 text-xs tracking-wide text-foreground-muted uppercase">Scenes</div>
              <SceneTiles size="md" />
            </div>
            <div>
              <div class="mb-1 text-xs tracking-wide text-foreground-muted uppercase">Pinned for tonight</div>
              {@render pinnedList()}
            </div>
          {:else}
            <DetailsBody path={proto.left} />
          {/if}
        </div>
      </aside>
    {/if}
  </div>
{/if}
