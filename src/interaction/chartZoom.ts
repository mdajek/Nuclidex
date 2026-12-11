
const MAX_ZOOM = 2.5;
const DEFAULT_ZOOM = 1;
const ZOOM_FACTOR = 1.2;

const FULL_DETAIL_ZOOM = 0.75;
const MASS_NUMBER_ZOOM = 0.35;
const ROW_LABELS_MIN_ZOOM = 0.16;

const ZOOM_TOLERANCE = 0.000001;

// Initialize chart zoom

export function initializeChartZoom(): void {

  // Retrieve required chart elements

  function getRequiredElement<T extends HTMLElement>(
    selector: string,
  ): T {
    const element = document.querySelector<T>(selector);

    if (element === null) {
      throw new Error(
        `Required element not found: ${selector}`,
      );
    }

    return element;
  }

  const viewport =
    getRequiredElement<HTMLElement>("#chart-viewport");

  const chart =
    getRequiredElement<HTMLElement>("#nuclide-chart");

  const zoomInButton =
    getRequiredElement<HTMLButtonElement>("#chart-zoom-in");

  const zoomOutButton =
    getRequiredElement<HTMLButtonElement>("#chart-zoom-out");

  const resetButton =
    getRequiredElement<HTMLButtonElement>("#chart-zoom-reset");

  const fitButton =
    getRequiredElement<HTMLButtonElement>("#chart-zoom-fit");

  const indicator =
    getRequiredElement<HTMLElement>("#chart-zoom-indicator");

  let currentZoom = DEFAULT_ZOOM;

  // Update the chart detail level

  function updateDetailLevel(): void {
    if (currentZoom >= FULL_DETAIL_ZOOM) {
      chart.dataset.detailLevel = "full";
    } else if (currentZoom >= MASS_NUMBER_ZOOM) {
      chart.dataset.detailLevel = "mass";
    } else {
      chart.dataset.detailLevel = "overview";
    }

    // Control element row label visibility

    chart.dataset.rowLabels =
      currentZoom > ROW_LABELS_MIN_ZOOM
        ? "visible"
        : "hidden";
  }

  // Apply the initial zoom

  chart.style.setProperty(
    "--chart-zoom",
    String(currentZoom),
  );

  chart.dataset.zoom = String(currentZoom);

  updateDetailLevel();

  // Store the original chart dimensions

  const baseWidth =
    chart.getBoundingClientRect().width;

  const baseHeight =
    chart.getBoundingClientRect().height;

  // Calculate the minimum zoom

  function getFitZoom(): number {
    const availableWidth = Math.max(
      1,
      viewport.clientWidth - 4,
    );

    const availableHeight = Math.max(
      1,
      viewport.clientHeight - 4,
    );

    return Math.min(
      DEFAULT_ZOOM,
      availableWidth / baseWidth,
      availableHeight / baseHeight,
    );
  }

  // Update zoom indicator and controls

  function updateControls(): void {
    const percentage = currentZoom * 100;

    indicator.textContent =
      percentage < 10
        ? `${percentage.toFixed(1)}%`
        : `${Math.round(percentage)}%`;

    zoomInButton.disabled =
      currentZoom >= MAX_ZOOM - ZOOM_TOLERANCE;

    zoomOutButton.disabled =
      currentZoom <= getFitZoom() + ZOOM_TOLERANCE;

    resetButton.disabled =
      Math.abs(currentZoom - DEFAULT_ZOOM) <
      ZOOM_TOLERANCE;
  }

  // Apply a new zoom level

  function setZoom(
    requestedZoom: number,
    anchorX: number,
    anchorY: number,
  ): void {
    if (viewport.classList.contains("is-panning")) {
      return;
    }

    const nextZoom = Math.min(
      MAX_ZOOM,
      Math.max(getFitZoom(), requestedZoom),
    );

    if (
      Math.abs(nextZoom - currentZoom) <
      ZOOM_TOLERANCE
    ) {
      updateControls();
      return;
    }

    // Preserve the selected chart position

    const chartX =
      (viewport.scrollLeft + anchorX) / currentZoom;

    const chartY =
      (viewport.scrollTop + anchorY) / currentZoom;

    // Apply the new zoom level

    currentZoom = nextZoom;

    chart.style.setProperty(
      "--chart-zoom",
      String(currentZoom),
    );

    chart.dataset.zoom = String(currentZoom);

    updateDetailLevel();

    // Restore the selected chart position

    viewport.scrollLeft =
      chartX * currentZoom - anchorX;

    viewport.scrollTop =
      chartY * currentZoom - anchorY;

    updateControls();
  }

  // Zoom relative to the viewport center

  function zoomAtCenter(
    requestedZoom: number,
  ): void {
    setZoom(
      requestedZoom,
      viewport.clientWidth / 2,
      viewport.clientHeight / 2,
    );
  }

  // Mouse wheel zoom

  viewport.addEventListener(
    "wheel",
    event => {
      event.preventDefault();

      if (
        event.deltaY === 0 ||
        viewport.classList.contains("is-panning")
      ) {
        return;
      }

      const requestedZoom =
        event.deltaY < 0
          ? currentZoom * ZOOM_FACTOR
          : currentZoom / ZOOM_FACTOR;

      const rect = viewport.getBoundingClientRect();

      const mouseX =
        event.clientX -
        rect.left -
        viewport.clientLeft;

      const mouseY =
        event.clientY -
        rect.top -
        viewport.clientTop;

      setZoom(
        requestedZoom,
        mouseX,
        mouseY,
      );
    },
    { passive: false },
  );

  // Zoom in button

  zoomInButton.addEventListener("click", () => {
    zoomAtCenter(
      currentZoom * ZOOM_FACTOR,
    );
  });

  // Zoom out button

  zoomOutButton.addEventListener("click", () => {
    zoomAtCenter(
      currentZoom / ZOOM_FACTOR,
    );
  });

  // Reset zoom button

  resetButton.addEventListener("click", () => {
    zoomAtCenter(DEFAULT_ZOOM);
  });

  // Fit the entire map

  fitButton.addEventListener("click", () => {
    if (viewport.classList.contains("is-panning")) {
      return;
    }

    zoomAtCenter(getFitZoom());

    viewport.scrollLeft = 0;
    viewport.scrollTop = 0;

    updateControls();
  });

  // Update controls when the viewport changes

  const resizeObserver = new ResizeObserver(() => {
    updateControls();
  });

  resizeObserver.observe(viewport);

  // Initialize the zoom controls

  updateControls();
}
