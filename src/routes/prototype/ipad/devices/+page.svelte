<script lang="ts">
  // PROTOTYPE — throwaway. The iPad prototype at each device's real size, for want
  // of an iPad on the network: an iframe exactly as many CSS pixels as the device
  // gives a web page, scaled down to fit this window. Sizes are Apple's published
  // points; the Safari and status-bar heights are approximate (iPadOS 18, compact
  // tabs). Mouse stands in for touch: right-click is long-press. The computers are
  // the web edition in a desktop browser, and tell the prototype to size for a mouse.
  import { replaceState } from "$app/navigation";
  import { onMount, untrack } from "svelte";
  import { toast } from "svelte-sonner";

  // The root layout's app-prefs load fails without the desktop backend; its toast
  // is not part of what is being judged.
  onMount(() => {
    const t = setTimeout(() => toast.dismiss(), 600);
    return () => clearTimeout(t);
  });

  // Computers are the web edition in a desktop browser: mouse, never rotated, and
  // the OS's own bar (Windows taskbar, macOS menu bar) off the height as well.
  type Kind = "tablet" | "phone" | "computer";
  type Device = { key: string; name: string; w: number; h: number; kind: Kind; os?: number };
  const devices: Device[] = [
    { key: "mini", name: "iPad mini", w: 744, h: 1133, kind: "tablet" },
    { key: "ipad11", name: "iPad / iPad Air 11″", w: 820, h: 1180, kind: "tablet" },
    { key: "pro11", name: "iPad Pro 11″", w: 834, h: 1210, kind: "tablet" },
    { key: "air13", name: "iPad Air 13″", w: 1024, h: 1366, kind: "tablet" },
    { key: "pro13", name: "iPad Pro 13″", w: 1032, h: 1376, kind: "tablet" },
    { key: "iphone", name: "iPhone 16", w: 393, h: 852, kind: "phone" },
    { key: "se", name: "iPhone SE", w: 375, h: 667, kind: "phone" },
    { key: "laptop", name: "Windows laptop", w: 1536, h: 864, kind: "computer", os: 48 },
    { key: "mba", name: "MacBook Air 13″", w: 1470, h: 956, kind: "computer", os: 37 },
    { key: "desktop", name: "Desktop 1080p", w: 1920, h: 1080, kind: "computer", os: 48 },
  ];

  // From location, not page.url: shallow replaceState leaves page.url behind.
  const q = new URL(location.href).searchParams;
  let variant = $state(q.get("variant") ?? "A");
  let landscape = $state(q.get("o") !== "portrait");
  let browserBar = $state(q.get("bar") !== "none");
  let keyboard = $state(q.get("kb") !== "0");
  let shown = $state<string[]>(q.get("d")?.split(",") ?? ["mini", "ipad11", "pro13"]);
  let reloadKey = $state(0);

  let areaW = $state(1200);
  let areaH = $state(800);

  // Keep the address shareable. Reading page.url here would make the effect rerun
  // on its own write, forever, so the URL is built from location untracked.
  $effect(() => {
    const params = {
      variant,
      o: landscape ? "landscape" : "portrait",
      bar: browserBar ? "safari" : "none",
      kb: keyboard ? "1" : "0",
      d: shown.join(","),
    };
    untrack(() => {
      const url = new URL(location.href);
      for (const [k, v] of Object.entries(params)) url.searchParams.set(k, v);
      // The first run comes before the router is up; that address is the one loaded.
      try {
        replaceState(url, {});
      } catch {}
    });
  });

  /** What a page gets: the screen, less the status bar and the browser's toolbar. */
  function viewport(d: Device) {
    if (d.kind === "computer") return { w: d.w, h: d.h - (d.os ?? 0) - (browserBar ? 85 : 0) };
    const phone = d.kind === "phone";
    const [w, h] = landscape ? [d.h, d.w] : [d.w, d.h];
    const status = phone ? (landscape ? 0 : 54) : 24;
    const bar = browserBar ? (phone ? (landscape ? 44 : 90) : 50) : 0;
    return { w, h: h - status - bar };
  }

  const frames = $derived(devices.filter((d) => shown.includes(d.key)).map((d) => ({ d, ...viewport(d) })));
  // One scale for all, so a mini looks smaller than a Pro, as it is.
  const scale = $derived.by(() => {
    if (!frames.length) return 1;
    // Gaps between frames, the area's padding, and each frame's 12px bezel.
    const gap = 32 * (frames.length - 1) + 32 + 12 * frames.length + 4;
    const totalW = frames.reduce((s, f) => s + f.w, 0);
    const maxH = Math.max(...frames.map((f) => f.h));
    return Math.min(1, (areaW - gap) / totalW, (areaH - 48) / maxH);
  });

  function toggle(key: string) {
    shown = shown.includes(key) ? shown.filter((k) => k !== key) : [...shown, key];
  }
</script>

{#if import.meta.env.DEV}
  <div class="fixed inset-0 flex flex-col bg-[#111] font-sans text-[13px] text-white/85">
    <header class="flex flex-wrap items-center gap-x-4 gap-y-2 border-b border-white/10 px-4 py-2">
      <div class="flex overflow-hidden rounded-md border border-white/15">
        {#each [["A", "Desktop, made touchable"], ["B", "One thing at a time"], ["C", "The table dock"]] as [k, label]}
          <button class="px-3 py-1.5 {variant === k ? 'bg-[#f5e663] text-black' : 'hover:bg-white/10'}" onclick={() => (variant = k)}>
            {k} · {label}
          </button>
        {/each}
      </div>
      <div class="flex overflow-hidden rounded-md border border-white/15">
        <button class="px-3 py-1.5 {landscape ? 'bg-white/20' : 'hover:bg-white/10'}" onclick={() => (landscape = true)}>Landscape</button>
        <button class="px-3 py-1.5 {!landscape ? 'bg-white/20' : 'hover:bg-white/10'}" onclick={() => (landscape = false)}>Portrait</button>
      </div>
      <label class="flex items-center gap-1.5"><input type="checkbox" bind:checked={browserBar} /> Browser toolbar</label>
      <label class="flex items-center gap-1.5"><input type="checkbox" bind:checked={keyboard} /> Fake keyboard when typing</label>
      <button class="rounded-md border border-white/15 px-3 py-1.5 hover:bg-white/10" onclick={() => reloadKey++}>Reset all</button>
      <div class="flex flex-wrap gap-1.5">
        {#each devices as d}
          <button
            class="rounded-full border px-2.5 py-1 {shown.includes(d.key) ? 'border-[#f5e663] text-[#f5e663]' : 'border-white/15 text-white/50'}"
            onclick={() => toggle(d.key)}>{d.name}</button
          >
        {/each}
      </div>
    </header>

    <div class="flex min-h-0 flex-1 items-start justify-center gap-8 overflow-auto p-4" bind:clientWidth={areaW} bind:clientHeight={areaH}>
      {#key reloadKey}
        {#each frames as f (f.d.key + variant + landscape + browserBar + keyboard)}
          {@const computer = f.d.kind === "computer"}
          <figure class="shrink-0">
            <figcaption class="mb-2 text-white/60">
              {f.d.name} · <span class="font-mono">{f.w}×{f.h}</span> · {computer ? "mouse" : "touch"}
            </figcaption>
            <div
              class="overflow-hidden border-[6px] border-[#2a2a2a] bg-black {computer ? 'rounded-md' : 'rounded-[18px]'}"
              style="width:{f.w * scale + 12}px; height:{f.h * scale + 12}px"
            >
              <iframe
                title={f.d.name}
                src="/prototype/ipad?variant={variant}&frame=1&kb={keyboard && !computer ? 1 : 0}&input={computer ? 'mouse' : 'touch'}"
                style="width:{f.w}px; height:{f.h}px; transform: scale({scale}); transform-origin: 0 0; border: 0"
              ></iframe>
            </div>
          </figure>
        {/each}
      {/key}
    </div>
  </div>
{/if}
