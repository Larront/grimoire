<script lang="ts">
  // PROTOTYPE — throwaway. Scenes as tiles you hit with a thumb mid-session: one tap
  // crossfades to it, a tap on the playing one pauses, long-press for its menu.
  import { Music, Pause, Play, Star } from "@lucide/svelte";
  import { scenes } from "./data";
  import { longpress } from "./gestures";
  import { proto } from "./proto.svelte";

  let { size = "md", favouritesOnly = false }: { size?: "sm" | "md" | "lg"; favouritesOnly?: boolean } = $props();

  const list = $derived(favouritesOnly ? scenes.filter((s) => s.fav) : scenes);
  const h = $derived(size === "lg" ? 120 : size === "md" ? 72 : 52);
</script>

<div class="grid gap-2 {size === 'lg' ? 'grid-cols-[repeat(auto-fill,minmax(200px,1fr))] gap-3' : 'grid-cols-1'}">
  {#each list as s (s.id)}
    {@const on = proto.playing === s.id}
    <button
      class="relative flex items-center gap-3 overflow-hidden rounded-md border px-3 text-left select-none active:scale-[0.98]
        {on ? 'border-primary' : 'border-background-border'}"
      style="height:{h}px; background: color-mix(in srgb, {s.color} 18%, var(--background-elevated)); -webkit-touch-callout: none"
      onclick={() => proto.play(s.id)}
      use:longpress={{
        onhold: (x, y) =>
          (proto.menu = {
            x,
            y,
            title: s.name,
            items: [
              { label: "Open in Scene Editor", run: () => proto.say("Scene Editor (stub)") },
              { label: s.fav ? "Remove from favourites" : "Add to favourites" },
              { label: "Copy into a note" },
            ],
          }),
      }}
    >
      <span class="grid size-9 shrink-0 place-items-center rounded-full bg-background/60">
        {#if on && !proto.paused}<Pause size={18} />{:else if on}<Play size={18} />{:else}<Music size={18} />{/if}
      </span>
      <span class="min-w-0 flex-1">
        <span class="block truncate font-heading text-[16px] text-foreground">{s.name}</span>
        {#if size !== "sm"}
          <span class="block truncate text-xs text-foreground-muted">
            {on ? (proto.paused ? "Paused" : "Playing") : s.tracks.join(" · ")}
          </span>
        {/if}
      </span>
      {#if s.fav && size === "lg"}<Star size={16} class="text-foreground-muted" />{/if}
    </button>
  {/each}
</div>
