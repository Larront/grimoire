<script lang="ts">
  // PROTOTYPE — throwaway. What floats over every variant: the long-press menu,
  // the toast line, and the on-screen keyboard with its formatting bar on top.
  import { Bold, Italic, Heading2, List, Link2, Slash, Undo2, ChevronDown } from "@lucide/svelte";
  import { onMount } from "svelte";
  import { proto } from "./proto.svelte";

  onMount(() => {
    const close = () => (proto.menu = null);
    document.addEventListener("proto:closemenu", close);
    return () => document.removeEventListener("proto:closemenu", close);
  });

  const menuPos = $derived.by(() => {
    if (!proto.menu) return null;
    const w = 240;
    const h = 52 + proto.menu.items.length * 44;
    return {
      left: Math.min(proto.menu.x, window.innerWidth - w - 8),
      top: Math.min(proto.menu.y, window.innerHeight - h - 8),
    };
  });

  const phone = $derived(proto.phone);

  function fmt(cmd: string, arg?: string) {
    document.execCommand(cmd, false, arg);
  }
</script>

{#if proto.menu && menuPos}
  <button class="fixed inset-0 z-40 bg-scrim/40" aria-label="Close menu" onclick={() => (proto.menu = null)}></button>
  <div
    class="fixed z-50 w-60 overflow-hidden rounded-md border border-background-border bg-background-elevated shadow-float
      {phone ? 'inset-x-2 bottom-2 w-auto' : ''}"
    style={phone ? "" : `left:${menuPos.left}px; top:${menuPos.top}px`}
  >
    <div class="truncate border-b border-background-border px-4 py-3 font-heading text-[15px] text-foreground">
      {proto.menu.title}
    </div>
    {#each proto.menu.items as item}
      <button
        class="block h-11 w-full px-4 text-left text-[15px] active:bg-hover-overlay {item.danger ? 'text-error' : 'text-foreground'}"
        onclick={() => {
          item.run?.();
          proto.menu = null;
        }}>{item.label}</button
      >
    {/each}
  </div>
{/if}

{#if proto.toast}
  <div
    class="fixed left-1/2 z-50 -translate-x-1/2 rounded-full bg-background-elevated px-4 py-2 text-sm text-foreground shadow-float"
    style="bottom: {proto.keyboardHeight + 72}px"
  >
    {proto.toast}
  </div>
{/if}

{#if proto.keyboardHeight > 0}
  <!-- The formatting bar rides on top of the keyboard, the way iPadOS's own
       shortcut bar does: the GM's thumbs are already there. -->
  <div
    class="fixed inset-x-0 z-30 flex h-12 items-center gap-1 border-t border-background-border bg-background-elevated px-2"
    style="bottom: {proto.keyboardHeight}px"
  >
    {#each [{ Icon: Bold, what: "bold" }, { Icon: Italic, what: "italic" }, { Icon: Heading2, what: "h2" }, { Icon: List, what: "list" }, { Icon: Link2, what: "link" }, { Icon: Slash, what: "block" }, { Icon: Undo2, what: "undo" }] as { Icon, what }}
      <button
        class="grid size-11 place-items-center rounded-sm text-foreground active:bg-hover-overlay"
        aria-label={what}
        onpointerdown={(e) => e.preventDefault()}
        onclick={() => {
          if (what === "bold") fmt("bold");
          else if (what === "italic") fmt("italic");
          else if (what === "h2") fmt("formatBlock", "h2");
          else if (what === "list") fmt("insertUnorderedList");
          else if (what === "undo") fmt("undo");
          else if (what === "link") fmt("insertText", "[[");
          else proto.say("Block menu: Callout, Infobox, Statblock, Timeline, Scene…");
        }}
      >
        <Icon size={20} />
      </button>
    {/each}
    <div class="flex-1"></div>
    <button
      class="flex h-11 items-center gap-1 rounded-sm px-3 text-sm text-foreground-muted active:bg-hover-overlay"
      onclick={() => (document.activeElement as HTMLElement | null)?.blur()}
    >
      Done <ChevronDown size={16} />
    </button>
  </div>
  {#if proto.realKeyboard === 0}
    <div
      class="fixed inset-x-0 bottom-0 z-30 grid place-items-center bg-[#2b2b2e] text-sm text-white/40"
      style="height: {proto.keyboardHeight}px"
    >
      on-screen keyboard (simulated)
    </div>
  {/if}
{/if}

<style>
  :global(.proto-ghost) {
    position: fixed;
    left: 0;
    top: 0;
    z-index: 60;
    width: 260px;
    pointer-events: none;
    opacity: 0.9;
    border-radius: 8px;
    background: var(--background-elevated);
    box-shadow: var(--elevation-float);
  }
  :global(.proto-drop-over) {
    outline: 2px solid var(--primary);
    outline-offset: -2px;
    background: var(--primary-subtle);
  }
</style>
