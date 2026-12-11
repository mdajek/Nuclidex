
import type { NuclideSelection } from "../types/nuclideSelection.js";

import {
  getCurrentSelection,
  setCurrentSelection,
  clearCurrentSelection,
} from "./selectionState.js";

// Retrieve required elements

function getRequiredElement<T extends HTMLElement>(
  selector: string,
): T {
  const element =
    document.querySelector<T>(selector);

  if (element === null) {
    throw new Error(
      `Required element not found: ${selector}`,
    );
  }

  return element;
}

// Initialize chart selection

export function initializeChartSelection(): void {
  const chart =
    getRequiredElement<HTMLElement>(
      "#nuclide-chart",
    );

  const viewport =
    getRequiredElement<HTMLElement>(
      "#chart-viewport",
    );

  const clearButton =
    getRequiredElement<HTMLButtonElement>(
      "#chart-clear-selection",
    );

  let selectedTile: HTMLDivElement | null = null;
  let selectedIsomer: HTMLDivElement | null = null;

  // Remove previous highlights

  function clearHighlights(): void {
    selectedTile?.classList.remove(
      "nuclide-tile--selected",
      "nuclide-tile--isomer-selected",
    );

    selectedIsomer?.classList.remove(
      "nuclide-isomer--selected",
    );

    selectedTile = null;
    selectedIsomer = null;
  }

  // Update the clear selection button

  function updateControls(): void {
    clearButton.disabled =
      getCurrentSelection() === null;
  }

  // Clear the current selection

  function clearSelection(): void {
    if (getCurrentSelection() === null) {
      return;
    }

    clearHighlights();
    clearCurrentSelection();

    updateControls();

    // Notify other application modules

    chart.dispatchEvent(
      new Event(
        "nuclide-selection-cleared",
        { bubbles: true },
      ),
    );

    console.log("Nuclide selection cleared.");
  }

  // Handle nuclide selection events

  chart.addEventListener(
    "nuclide-selected",
    event => {
      const selection: NuclideSelection =
        event.detail;

      // Locate the selected nuclide tile

      const tile =
        chart.querySelector<HTMLDivElement>(
          `.nuclide-tile` +
          `[data-atomic-number="${selection.atomicNumber}"]` +
          `[data-mass-number="${selection.massNumber}"]`,
        );

      if (!tile) {
        console.warn(
          "Selected nuclide tile not found.",
        );

        return;
      }

      // Locate the selected isomer

      const isomer =
        selection.stateIndex > 0
          ? tile.querySelector<HTMLDivElement>(
              `.nuclide-isomer` +
              `[data-state-index="${selection.stateIndex}"]`,
            )
          : null;

      if (
        selection.stateIndex > 0 &&
        isomer === null
      ) {
        console.warn(
          "Selected isomer element not found.",
        );

        return;
      }

      // Remove the previous selection

      clearHighlights();

      // Store the current selection

      setCurrentSelection(selection);

      selectedTile = tile;

      // Highlight the selected nuclide

      tile.classList.add(
        "nuclide-tile--selected",
      );

      // Highlight the selected isomer

      if (isomer !== null) {
        tile.classList.add(
          "nuclide-tile--isomer-selected",
        );

        isomer.classList.add(
          "nuclide-isomer--selected",
        );

        selectedIsomer = isomer;
      }

      updateControls();
    },
  );

  // Clear selection using the toolbar button

  clearButton.addEventListener(
    "click",
    clearSelection,
  );

  // Clear selection by clicking empty chart space

  viewport.addEventListener(
    "click",
    event => {
      if (
        event.button !== 0 ||
        viewport.classList.contains("is-panning")
      ) {
        return;
      }

      if (
        event.target === chart ||
        event.target === viewport
      ) {
        clearSelection();
      }
    },
  );

  // Clear selection using Escape

  document.addEventListener(
    "keydown",
    event => {
      if (event.key !== "Escape") {
        return;
      }

      const searchResults =
        document.getElementById(
          "nuclide-search-results",
        );

      const searchContainer =
        document.getElementById(
          "nuclide-search",
        );

      // Allow Escape to close search suggestions first

      if (
        searchResults &&
        !searchResults.hidden &&
        event.target instanceof Node &&
        searchContainer?.contains(event.target)
      ) {
        return;
      }

      clearSelection();
    },
    { capture: true },
  );

  // Initialize selection controls

  updateControls();
}
