
export function initializeChartPanning(): void {
  const viewport = document.getElementById("chart-viewport");

  if (!viewport) {
    throw new Error("Chart viewport not found.");
  }

  let activePointerId: number | null = null;

  let startX = 0;
  let startY = 0;

  let startScrollLeft = 0;
  let startScrollTop = 0;

  // Disable the context menu inside the chart

  viewport.addEventListener("contextmenu", (event) => {
    event.preventDefault();
  });

  // Start panning with the right mouse button

  viewport.addEventListener("pointerdown", (event) => {
    if (event.button !== 2 || activePointerId !== null) {
      return;
    }

    event.preventDefault();

    activePointerId = event.pointerId;

    startX = event.clientX;
    startY = event.clientY;

    startScrollLeft = viewport.scrollLeft;
    startScrollTop = viewport.scrollTop;

    viewport.setPointerCapture(event.pointerId);

    viewport.classList.add("is-panning");
  });

  // Move the chart

  viewport.addEventListener("pointermove", (event) => {
    if (event.pointerId !== activePointerId) {
      return;
    }

    const deltaX = event.clientX - startX;
    const deltaY = event.clientY - startY;

    viewport.scrollLeft = startScrollLeft - deltaX;
    viewport.scrollTop = startScrollTop - deltaY;
  });

  // Stop panning

  function stopPanning(event: PointerEvent): void {
    if (event.pointerId !== activePointerId) {
      return;
    }

    activePointerId = null;

    viewport!.classList.remove("is-panning");

    if (viewport!.hasPointerCapture(event.pointerId)) {
      viewport!.releasePointerCapture(event.pointerId);
    }
  }

  viewport.addEventListener("pointerup", stopPanning);
  viewport.addEventListener("pointercancel", stopPanning);
  viewport.addEventListener("lostpointercapture", stopPanning);
}
