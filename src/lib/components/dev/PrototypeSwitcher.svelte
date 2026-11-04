<script lang="ts">
  // Dev-only bar for flipping between a prototype's variants (`?variant=`). Never
  // part of a design being judged, and gone from production builds: the routes
  // that mount it render nothing outside `import.meta.env.DEV`.
  import { goto } from "$app/navigation";
  import { page } from "$app/state";
  import type { Snippet } from "svelte";

  let { variants, current, extra }: { variants: { key: string; name: string }[]; current: string; extra?: Snippet } = $props();

  let small = $state(false);
  const i = $derived(Math.max(0, variants.findIndex((v) => v.key === current)));

  function go(step: number) {
    const next = variants[(i + step + variants.length) % variants.length];
    const url = new URL(page.url);
    url.searchParams.set("variant", next.key);
    goto(url, { replaceState: true, keepFocus: true, noScroll: true });
  }

  function onkey(e: KeyboardEvent) {
    const t = e.target as HTMLElement | null;
    if (t?.closest("input, textarea, [contenteditable='true']")) return;
    if (e.key === "ArrowLeft") go(-1);
    if (e.key === "ArrowRight") go(1);
  }
</script>

<svelte:window onkeydown={onkey} />

{#if small}
  <button
    class="fixed top-2 right-2 z-[9999] grid size-8 place-items-center rounded-full bg-[#f5e663] font-mono text-[12px] text-black shadow-lg"
    aria-label="Show variant switcher"
    onclick={() => (small = false)}>{variants[i].key}</button
  >
{:else}
  <div
    class="fixed top-2 left-1/2 z-[9999] flex max-w-[calc(100vw-16px)] -translate-x-1/2 items-center gap-1 rounded-full bg-[#f5e663] px-1 py-1 font-mono text-[12px] text-black shadow-lg"
  >
    <button class="grid size-8 place-items-center rounded-full hover:bg-black/10" aria-label="Previous variant" onclick={() => go(-1)}>←</button>
    <span class="truncate px-2 whitespace-nowrap">{variants[i].key} ({variants[i].name})</span>
    <button class="grid size-8 place-items-center rounded-full hover:bg-black/10" aria-label="Next variant" onclick={() => go(1)}>→</button>
    {@render extra?.()}
    <button class="grid size-8 shrink-0 place-items-center rounded-full hover:bg-black/10" aria-label="Hide variant switcher" onclick={() => (small = true)}>–</button>
  </div>
{/if}
