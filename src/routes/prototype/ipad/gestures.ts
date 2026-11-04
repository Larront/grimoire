// PROTOTYPE — throwaway. Long-press (the touch stand-in for right-click and
// hover), and long-press-then-drag, as a Svelte action on pointer events. A
// mouse right-click raises the same menu so the prototype works on desktop.

type Opts = {
  /** Held still for HOLD_MS: raise the menu. */
  onhold: (x: number, y: number) => void;
  /** Moved after the hold: the menu gives way to a drag. */
  ondrop?: (target: Element | null) => void;
};

const HOLD_MS = 450;
const SLOP = 8;

export function longpress(node: HTMLElement, opts: Opts) {
  let timer: ReturnType<typeof setTimeout> | null = null;
  let start: { x: number; y: number } | null = null;
  let held = false;
  let dragging = false;
  let ghost: HTMLElement | null = null;
  let over: Element | null = null;

  const clear = () => {
    if (timer) clearTimeout(timer);
    timer = null;
  };

  function down(e: PointerEvent) {
    if (e.pointerType === "mouse") return;
    start = { x: e.clientX, y: e.clientY };
    held = false;
    dragging = false;
    timer = setTimeout(() => {
      held = true;
      navigator.vibrate?.(10);
      opts.onhold(start!.x, start!.y);
    }, HOLD_MS);
  }

  function move(e: PointerEvent) {
    if (!start) return;
    const far = Math.hypot(e.clientX - start.x, e.clientY - start.y) > SLOP;
    if (!held) {
      if (far) {
        clear();
        start = null;
      }
      return;
    }
    if (!opts.ondrop) return;
    if (!dragging && far) {
      dragging = true;
      node.setPointerCapture(e.pointerId);
      ghost = node.cloneNode(true) as HTMLElement;
      ghost.className += " proto-ghost";
      document.body.append(ghost);
      // Lifting the row out dismisses its menu, as on iPadOS.
      document.dispatchEvent(new CustomEvent("proto:closemenu"));
    }
    if (dragging && ghost) {
      e.preventDefault();
      ghost.style.transform = `translate(${e.clientX - 40}px, ${e.clientY - 20}px)`;
      const target = document.elementFromPoint(e.clientX, e.clientY)?.closest("[data-drop]") ?? null;
      if (target !== over) {
        over?.classList.remove("proto-drop-over");
        target?.classList.add("proto-drop-over");
        over = target;
      }
    }
  }

  function up() {
    clear();
    if (dragging) {
      opts.ondrop?.(over);
      over?.classList.remove("proto-drop-over");
      ghost?.remove();
    }
    ghost = null;
    over = null;
    dragging = false;
    start = null;
  }

  function click(e: MouseEvent) {
    // The tap that ends a long-press is not also a tap on the row.
    if (held) {
      e.preventDefault();
      e.stopImmediatePropagation();
      held = false;
    }
  }

  function context(e: MouseEvent) {
    e.preventDefault();
    if (!held) opts.onhold(e.clientX, e.clientY);
  }

  // Safari decides to scroll on the first touchmove and then cancels the pointer;
  // once the hold has fired, the finger belongs to the drag instead.
  function touchmove(e: TouchEvent) {
    if (held && opts.ondrop) e.preventDefault();
  }

  node.addEventListener("touchmove", touchmove, { passive: false });
  node.addEventListener("pointerdown", down);
  node.addEventListener("pointermove", move);
  node.addEventListener("pointerup", up);
  node.addEventListener("pointercancel", up);
  node.addEventListener("click", click, true);
  node.addEventListener("contextmenu", context);
  return {
    update(next: Opts) {
      opts = next;
    },
    destroy() {
      clear();
      node.removeEventListener("touchmove", touchmove);
      node.removeEventListener("pointerdown", down);
      node.removeEventListener("pointermove", move);
      node.removeEventListener("pointerup", up);
      node.removeEventListener("pointercancel", up);
      node.removeEventListener("click", click, true);
      node.removeEventListener("contextmenu", context);
    },
  };
}
