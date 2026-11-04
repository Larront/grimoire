<script lang="ts">
  // PROTOTYPE — throwaway. A Details Pane body: enough to judge where it goes, not
  // what it says.
  import { notes, titleOf } from "./data";
  import { proto } from "./proto.svelte";

  let { path }: { path: string } = $props();

  const front = $derived((notes[path] ?? "").match(/^---\n([\s\S]*?)\n---/)?.[1] ?? "");
  const tags = $derived(front.match(/tags: \[(.*)\]/)?.[1]?.split(", ") ?? []);
  const aliases = $derived(front.match(/aliases: \[(.*)\]/)?.[1]?.split(", ") ?? []);
  const name = $derived(titleOf(path));
  const backlinks = $derived(
    Object.entries(notes)
      .filter(([p, t]) => p !== path && t.includes(`[[${path}`))
      .map(([p]) => p),
  );
</script>

<div class="space-y-5 p-4 text-[15px]">
  <div class="font-heading text-[18px]">{name}</div>
  {#if path.endsWith(".md")}
    <section>
      <h3 class="mb-2 text-xs tracking-wide text-foreground-muted uppercase">Tags</h3>
      <div class="flex flex-wrap gap-1.5">
        {#each tags as t}<span class="rounded-full bg-primary-subtle px-3 py-1 text-sm text-primary">{t}</span>{/each}
        <button class="h-8 rounded-full border border-dashed border-background-border px-3 text-sm text-foreground-muted">+ Tag</button>
      </div>
    </section>
    {#if aliases.length}
      <section>
        <h3 class="mb-2 text-xs tracking-wide text-foreground-muted uppercase">Aliases</h3>
        <div class="flex flex-wrap gap-1.5">
          {#each aliases as a}<span class="rounded-full bg-background-subtle px-3 py-1 text-sm">{a}</span>{/each}
        </div>
      </section>
    {/if}
    <section>
      <h3 class="mb-2 text-xs tracking-wide text-foreground-muted uppercase">Linked from</h3>
      {#each backlinks as b}
        <button class="block h-11 w-full truncate rounded-sm px-2 text-left text-primary active:bg-hover-overlay" onclick={() => proto.open(b)}>
          {titleOf(b)}
        </button>
      {:else}
        <p class="text-foreground-muted">Nothing links here yet.</p>
      {/each}
    </section>
  {:else}
    <p class="text-foreground-muted">Map details: pin categories, unlinked pins.</p>
  {/if}
</div>
