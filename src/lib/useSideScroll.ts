import { useEffect, type RefObject } from 'react';

/** Sideways scrolling for a row: Shift + wheel, trackpad swipes, and drag with the mouse. */
export function useSideScroll(ref: RefObject<HTMLElement | null>) {
  useEffect(() => {
    const el = ref.current!;
    let target = el.scrollLeft, raf = 0, down = false, dragged = false, startX = 0, startLeft = 0, lastX = 0, speed = 0;

    const glide = () => {
      const gap = target - el.scrollLeft;
      if (Math.abs(gap) < 1) { raf = 0; return; }
      el.scrollLeft += Math.abs(gap) < 6 ? Math.sign(gap) : gap * 0.17;
      raf = requestAnimationFrame(glide);
    };
    const to = (x: number) => {
      target = Math.max(0, Math.min(el.scrollWidth - el.clientWidth, x));
      if (!raf) raf = requestAnimationFrame(glide);
    };
    const halt = () => {
      cancelAnimationFrame(raf);
      raf = 0;
    };

    const wheel = (e: WheelEvent) => {
      const sideways = e.shiftKey || Math.abs(e.deltaX) > Math.abs(e.deltaY);
      if (!sideways || e.ctrlKey) return; // plain wheel keeps scrolling the page
      e.preventDefault();
      e.stopPropagation();
      const step = (e.deltaX || e.deltaY) * (e.deltaMode === 1 ? 32 : 1);
      to((raf ? target : el.scrollLeft) + step * (e.shiftKey ? 1.6 : 1));
    };
    const press = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse' || e.button) return;
      halt();
      down = true;
      dragged = false;
      speed = 0;
      startX = lastX = e.clientX;
      startLeft = el.scrollLeft;
    };
    const move = (e: PointerEvent) => {
      if (!down) return;
      if (!dragged && Math.abs(e.clientX - startX) > 6) {
        dragged = true;
        el.classList.add('dragging');
      }
      if (!dragged) return;
      speed = speed * 0.6 + (lastX - e.clientX) * 0.4;
      lastX = e.clientX;
      el.scrollLeft = startLeft + startX - e.clientX;
    };
    const release = () => {
      if (!down) return;
      down = false;
      el.classList.remove('dragging');
      if (dragged) to(el.scrollLeft + speed * 14);
    };
    // A drag that ends on a card should not open it.
    const click = (e: MouseEvent) => {
      if (!dragged) return;
      e.preventDefault();
      e.stopPropagation();
      dragged = false;
    };
    const noGhost = (e: Event) => e.preventDefault();

    el.addEventListener('wheel', wheel, { passive: false });
    el.addEventListener('pointerdown', press);
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', release);
    window.addEventListener('blur', release);
    el.addEventListener('click', click, true);
    el.addEventListener('dragstart', noGhost);
    return () => {
      halt();
      el.removeEventListener('wheel', wheel);
      el.removeEventListener('pointerdown', press);
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', release);
      window.removeEventListener('blur', release);
      el.removeEventListener('click', click, true);
      el.removeEventListener('dragstart', noGhost);
    };
  }, [ref]);
}
