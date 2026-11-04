<script lang="ts">
  // PROTOTYPE — throwaway. A note, editable by touch. Not TipTap: just enough
  // contenteditable to raise the keyboard and see what stays on screen with it up.
  // Tapping a link follows it; tapping a scene block plays it.
  import { notes, render, titleOf } from "./data";
  import { proto } from "./proto.svelte";

  let { path, onlink = (p: string) => proto.open(p) }: { path: string; onlink?: (p: string) => void } = $props();

  const html = $derived(render(notes[path] ?? ""));

  function tap(e: MouseEvent) {
    const t = e.target as HTMLElement;
    const link = t.closest<HTMLElement>(".wikilink");
    if (link) {
      e.preventDefault();
      onlink(link.dataset.path!);
      return;
    }
    const scene = t.closest<HTMLElement>("[data-scene]");
    if (scene) {
      e.preventDefault();
      proto.playByName(scene.dataset.scene!);
    }
  }
</script>

<article class="proto-note mx-auto max-w-[44rem] px-6 pt-8 md:px-10" style="padding-bottom: {proto.keyboardHeight + 120}px">
  <h1 class="mb-6 border-b border-background-border pb-4 font-heading text-[34px] leading-tight text-foreground">
    {titleOf(path)}
  </h1>
  <!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
  <div
    class="text-[17px] leading-relaxed text-foreground outline-none"
    contenteditable="true"
    spellcheck="false"
    onfocus={() => (proto.editing = true)}
    onblur={() => (proto.editing = false)}
    onclick={tap}
  >
    {@html html}
  </div>
</article>

<style>
  .proto-note :global(h2) {
    font-family: var(--font-heading);
    font-size: 24px;
    margin: 1.6em 0 0.5em;
  }
  .proto-note :global(h3) {
    font-family: var(--font-heading);
    font-size: 19px;
    margin: 1.2em 0 0.4em;
  }
  .proto-note :global(p) {
    margin: 0 0 0.9em;
  }
  .proto-note :global(ul) {
    list-style: disc;
    padding-left: 1.4em;
    margin-bottom: 0.9em;
  }
  .proto-note :global(.wikilink) {
    color: var(--primary);
    cursor: pointer;
    /* Bigger than the text: a fingertip lands near a link, not on it. */
    padding: 4px 0;
  }
  .proto-note :global(.proto-block) {
    margin: 1em 0;
    padding: 14px 16px;
    border-radius: 8px;
    background: var(--background-elevated);
    border: 1px solid var(--background-border);
    font-family: var(--font-heading);
    user-select: none;
  }
  .proto-note :global(.proto-block span) {
    font-family: var(--font-sans);
    font-size: 13px;
    color: var(--foreground-muted);
    margin-left: 8px;
  }
  .proto-note :global(.proto-infobox) {
    float: right;
    width: 240px;
    margin: 0 0 1em 1.5em;
    padding: 12px;
    border-radius: 8px;
    background: var(--background-elevated);
    font-size: 14px;
  }
  .proto-note :global(.proto-infobox img) {
    border-radius: 6px;
    margin-bottom: 8px;
  }
  @media (max-width: 599px), (max-height: 599px) and (max-width: 960px) {
    .proto-note :global(.proto-infobox) {
      float: none;
      width: auto;
      margin: 0 0 1em;
    }
  }
</style>
