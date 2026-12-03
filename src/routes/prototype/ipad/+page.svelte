<script lang="ts">
  // PROTOTYPE — throwaway. Three variants of the app shell for an iPad by touch,
  // switchable via `?variant=A|B|C`, on a throwaway route: the real shell needs an
  // open ledger, which a browser cannot have yet. Ticket: "iPad touch layout: the
  // shell, panes, Files tree, maps and editor by touch" on the web-edition map.
  import { page } from "$app/state";
  import { onMount } from "svelte";
  import { toast } from "svelte-sonner";
  import PrototypeSwitcher from "$lib/components/dev/PrototypeSwitcher.svelte";
  import Overlays from "./Overlays.svelte";
  import VariantA, { name as nameA } from "./VariantA.svelte";
  import VariantB, { name as nameB } from "./VariantB.svelte";
  import VariantC, { name as nameC } from "./VariantC.svelte";
  import { proto } from "./proto.svelte";

  // The root layout's app-prefs load fails without the desktop backend and raises
  // an error toast that is not part of what is being judged.
  onMount(() => {
    const t = setTimeout(() => toast.dismiss(), 600);
    return () => clearTimeout(t);
  });

  const variant = $derived(page.url.searchParams.get("variant") ?? "A");
  // Inside the device frames (./devices) the frame page owns the controls.
  const framed = page.url.searchParams.get("frame") === "1";
  if (page.url.searchParams.get("kb") === "0") proto.simulateKeyboard = false;
  const input = page.url.searchParams.get("input");
  if (input) proto.touch = input === "touch";
  let w = $state(0);
  let h = $state(0);
</script>

<svelte:window bind:innerWidth={w} bind:innerHeight={h} />

{#if import.meta.env.DEV}
  <div class="fixed inset-x-0 top-0 overflow-hidden" style="height: {h - proto.keyboardHeight}px; touch-action: manipulation">
    {#if variant === "B"}<VariantB />{:else if variant === "C"}<VariantC />{:else}<VariantA />{/if}
  </div>
  <Overlays />
  {#if !framed}
  <PrototypeSwitcher
    variants={[
      { key: "A", name: nameA },
      { key: "B", name: nameB },
      { key: "C", name: nameC },
    ]}
    current={variant}
  >
    {#snippet extra()}
      <span class="px-1 opacity-60">{w}×{h}</span>
      <label class="flex items-center gap-1 pr-3">
        <input type="checkbox" bind:checked={proto.simulateKeyboard} /> fake keyboard
      </label>
    {/snippet}
  </PrototypeSwitcher>
  {/if}
{/if}
