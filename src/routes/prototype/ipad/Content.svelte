<script lang="ts">
  // PROTOTYPE — throwaway. Whatever a pane holds: a note, the map, the PDF stand-in
  // or All Scenes. Shared by the variants; the shells around it are what differ.
  import { FileType } from "@lucide/svelte";
  import NoteView from "./NoteView.svelte";
  import TouchMap from "./TouchMap.svelte";
  import SceneTiles from "./SceneTiles.svelte";
  import { proto } from "./proto.svelte";

  let { path, onlink }: { path: string; onlink?: (p: string) => void } = $props();
</script>

<div class="h-full overflow-y-auto overscroll-contain" style="-webkit-overflow-scrolling: touch">
  {#if path === "map:ashfen"}
    <TouchMap onpinnote={onlink} />
  {:else if path === "pdf:shadow"}
    <div class="grid h-full place-items-center p-8 text-center text-foreground-muted">
      <div>
        <FileType size={40} class="mx-auto mb-3" />
        PDF viewer stand-in — pinch-zoom pages, tap a Scene-link to play.
      </div>
    </div>
  {:else if path === "scenes"}
    <div class="mx-auto max-w-4xl p-6">
      <h1 class="mb-5 font-heading text-[28px]">All Scenes</h1>
      <SceneTiles size="lg" />
    </div>
  {:else}
    {#key path}
      <NoteView {path} onlink={onlink ?? ((p) => proto.open(p))} />
    {/key}
  {/if}
</div>
