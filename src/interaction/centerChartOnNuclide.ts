
import type { NuclideSelection } from "../types/nuclideSelection.js";

const MIN_SELECTION_ZOOM = 0.75;

// Center the chart on a selected nuclide

export function centerChartOnNuclide(
  selection: NuclideSelection,
): boolean {
  const viewport =
    document.getElementById("chart-viewport");

  const chart =
    document.getElementById("nuclide-chart");

  if (!viewport || !chart) {
    return false;
  }

  // Find the selected nuclide tile

  const tile = chart.querySelector<HTMLDivElement>(
    `.nuclide-tile` +
    `[data-atomic-number="${selection.atomicNumber}"]` +
    `[data-mass-number="${selection.massNumber}"]`,
  );

  if (!tile) {
    console.warn("Selected nuclide tile not found.");
    return false;
  }

  // Restore detailed visualization if necessary

  const currentZoom = Number(chart.dataset.zoom ?? "1");

  if (currentZoom < MIN_SELECTION_ZOOM) {
    const resetButton =
      document.querySelector<HTMLButtonElement>(
        "#chart-zoom-reset",
      );

    resetButton?.click();
  }

  // Calculate the tile position

  const viewportRect =
    viewport.getBoundingClientRect();

  const tileRect =
    tile.getBoundingClientRect();

  const targetScrollLeft =
    viewport.scrollLeft +
    tileRect.left -
    viewportRect.left -
    viewport.clientLeft +
    tileRect.width / 2 -
    viewport.clientWidth / 2;

  const targetScrollTop =
    viewport.scrollTop +
    tileRect.top -
    viewportRect.top -
    viewport.clientTop +
    tileRect.height / 2 -
    viewport.clientHeight / 2;

  // Center the selected nuclide

  viewport.scrollTo({
    left: targetScrollLeft,
    top: targetScrollTop,
    behavior: "instant",
  });

  return true;
}
