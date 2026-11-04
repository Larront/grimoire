<script lang="ts">
  // PROTOTYPE — throwaway. The Ashfen Region map on Leaflet, as MapCanvas does it:
  // pinch to zoom and drag to pan come free. Pins are drawn with a 44px hit area.
  // Placing: the Place-pin tool then a tap, or a long-press on empty map.
  // Moving: tap a pin, then Move — pins stay locked until asked, as on desktop,
  // so a pan that starts on a pin never drags it by accident.
  import "leaflet/dist/leaflet.css";
  import { onMount } from "svelte";
  import { MapPinPlus, Move, X, FileText } from "@lucide/svelte";
  import type { Map as LeafletMap, Marker } from "leaflet";
  import { map as sample } from "./data";
  import { proto } from "./proto.svelte";

  let { onpinnote = (p: string) => proto.open(p, "right") }: { onpinnote?: (p: string) => void } = $props();

  let el: HTMLDivElement;
  let placing = $state(false);
  let selected = $state<{ id: number; title: string; note?: string } | null>(null);
  let unlocked = $state(false);
  let lmap: LeafletMap;
  const markers = new Map<number, Marker>();
  let nextId = 10;

  onMount(() => {
    let L: typeof import("leaflet");
    let alive = true;
    import("leaflet").then((mod) => {
      if (!alive) return;
      L = mod.default ?? mod;
      const img = new Image();
      img.onload = () => {
        const h = img.naturalHeight;
        const w = img.naturalWidth;
        const bounds: [[number, number], [number, number]] = [[0, 0], [h, w]];
        lmap = L.map(el, { crs: L.CRS.Simple, minZoom: -3, maxZoom: 2, zoomSnap: 0, zoomControl: false, attributionControl: false });
        L.imageOverlay(sample.url, bounds).addTo(lmap);
        lmap.fitBounds(bounds);
        const add = (id: number, x: number, y: number, title: string, note?: string) => {
          const icon = L.divIcon({
            className: "",
            html: `<div class="proto-pin"><span></span></div>`,
            iconSize: [44, 44],
            iconAnchor: [22, 40],
          });
          const m = L.marker([y * h, x * w], { icon, draggable: false }).addTo(lmap);
          m.on("click", () => {
            selected = { id, title, note };
            unlocked = false;
            markers.forEach((mm) => mm.dragging?.disable());
          });
          m.on("dragend", () => proto.say(`Moved “${title}”`));
          markers.set(id, m);
        };
        for (const p of sample.pins) add(p.id, p.x, p.y, p.title, p.note);

        lmap.on("click", (e) => {
          if (!placing) {
            selected = null;
            return;
          }
          placing = false;
          add(nextId++, e.latlng.lng / w, e.latlng.lat / h, "New pin");
          proto.say("Pin placed — name it in Details");
        });

        // Long-press empty map to drop a pin. Leaflet raises no contextmenu for a
        // held finger on iPad Safari, so this is ours; two fingers cancel it.
        let hold: ReturnType<typeof setTimeout> | null = null;
        let fingers = 0;
        el.addEventListener("touchstart", (ev) => {
          fingers = ev.touches.length;
          if (hold) clearTimeout(hold);
          if (fingers !== 1 || (ev.target as HTMLElement).closest(".proto-pin")) return;
          const t = ev.touches[0];
          hold = setTimeout(() => {
            const ll = lmap.containerPointToLatLng(L.point(t.clientX - el.getBoundingClientRect().left, t.clientY - el.getBoundingClientRect().top));
            add(nextId++, ll.lng / w, ll.lat / h, "New pin");
            navigator.vibrate?.(10);
            proto.say("Pin dropped by long-press");
          }, 550);
        });
        const cancel = () => hold && clearTimeout(hold);
        el.addEventListener("touchmove", cancel);
        el.addEventListener("touchend", cancel);
      };
      img.src = sample.url;
    });
    const ro = new ResizeObserver(() => lmap?.invalidateSize());
    ro.observe(el);
    return () => {
      alive = false;
      ro.disconnect();
      lmap?.remove();
    };
  });

  function unlock() {
    if (!selected) return;
    unlocked = !unlocked;
    const m = markers.get(selected.id);
    if (unlocked) m?.dragging?.enable();
    else m?.dragging?.disable();
  }
</script>

<div class="relative h-full w-full overflow-hidden bg-background-subtle">
  <div bind:this={el} class="absolute inset-0 {placing ? 'placing' : ''}" style="background: var(--background-subtle)"></div>

  <div class="absolute top-3 left-3 z-[500] flex gap-2">
    <button
      class="flex h-11 items-center gap-2 rounded-md px-4 text-[15px] shadow-float {placing
        ? 'bg-primary text-primary-foreground'
        : 'bg-background-elevated text-foreground'}"
      onclick={() => (placing = !placing)}
    >
      {#if placing}<X size={18} /> Cancel{:else}<MapPinPlus size={18} /> Place pin{/if}
    </button>
  </div>

  {#if placing}
    <div class="absolute top-16 left-3 z-[500] rounded-md bg-background-elevated px-3 py-2 text-sm text-foreground-muted shadow-float">
      Tap where the pin goes. Pinch and drag still move the map.
    </div>
  {/if}

  {#if selected}
    <div class="absolute inset-x-3 bottom-3 z-[500] mx-auto flex max-w-md items-center gap-2 rounded-md bg-background-elevated p-2 shadow-float">
      <span class="min-w-0 flex-1 truncate px-2 font-heading text-[16px]">{selected.title}</span>
      {#if selected.note}
        <button class="flex h-11 items-center gap-1.5 rounded-sm px-3 text-[15px] active:bg-hover-overlay" onclick={() => onpinnote(selected!.note!)}>
          <FileText size={18} /> Open note
        </button>
      {/if}
      <button
        class="flex h-11 items-center gap-1.5 rounded-sm px-3 text-[15px] {unlocked ? 'bg-primary-subtle text-primary' : 'active:bg-hover-overlay'}"
        onclick={unlock}
      >
        <Move size={18} /> {unlocked ? "Drag it" : "Move"}
      </button>
    </div>
  {/if}
</div>

<style>
  :global(.proto-pin) {
    width: 44px;
    height: 44px;
    display: grid;
    place-items: end center;
  }
  :global(.proto-pin span) {
    width: 22px;
    height: 22px;
    border-radius: 50% 50% 50% 0;
    transform: rotate(-45deg);
    background: var(--primary);
    border: 2px solid var(--background);
    margin-bottom: 6px;
  }
  .placing :global(.leaflet-container) {
    cursor: crosshair;
  }
</style>
