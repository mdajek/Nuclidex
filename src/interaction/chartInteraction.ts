
import type { NuclearDataRepository } from "../data/nuclearDataRepository.js";

import type {
  NuclideSelection,
  NuclideSelectionEvent,
} from "../types/nuclideSelection.js";

// Initialize nuclide tile interactions

export function initializeChartInteraction(
  repository: NuclearDataRepository,
): void {
  const chart = document.getElementById("nuclide-chart");

  if (!chart) {
    throw new Error("Nuclide chart not found.");
  }

  // Handle nuclear state clicks

  chart.addEventListener("click", event => {
    if (
      event.button !== 0 ||
      !(event.target instanceof Element)
    ) {
      return;
    }

    // Identify the selected nuclide tile

    const tile = event.target.closest<HTMLDivElement>(
      ".nuclide-tile",
    );

    if (!tile || !chart.contains(tile)) {
      return;
    }

    // Identify the selected isomer

    const isomer = event.target.closest<HTMLDivElement>(
      ".nuclide-isomer",
    );

    // Retrieve identification data

    const atomicNumber = Number(tile.dataset.atomicNumber);
    const massNumber = Number(tile.dataset.massNumber);

    const stateIndex = isomer
      ? Number(isomer.dataset.stateIndex)
      : 0;

    // Validate identification data

    if (
      !Number.isInteger(atomicNumber) ||
      !Number.isInteger(massNumber) ||
      !Number.isInteger(stateIndex) ||
      atomicNumber < 0 ||
      massNumber < 1 ||
      atomicNumber > massNumber ||
      stateIndex < 0 ||
      (isomer !== null && stateIndex === 0)
    ) {
      console.warn("Invalid nuclear state identification.");
      return;
    }

    // Retrieve basic nuclide data

    const basicNuclide = repository.getBasicNuclide(
      atomicNumber,
      massNumber,
    );

    if (basicNuclide === undefined) {
      console.warn("Basic nuclide data not found.");
      return;
    }

    // Retrieve detailed nuclear state data

    const nuclearState = repository.getNuclide(
      atomicNumber,
      massNumber,
      stateIndex,
    );

    // Validate isomer availability

    if (stateIndex > 0 && nuclearState === undefined) {
      console.warn("Selected isomer data not found.");
      return;
    }

    // Create the nuclide selection

    const selection: NuclideSelection = {
      atomicNumber: basicNuclide.atomicNumber,
      neutronNumber: basicNuclide.neutronNumber,
      massNumber: basicNuclide.massNumber,
      symbol: basicNuclide.symbol,

      stateIndex,

      stateType:
        stateIndex === 0
          ? "ground-state"
          : "isomer",

      dataStatus:
        nuclearState !== undefined
          ? "detailed"
          : "basic-only",

      basicNuclide,
      nuclearState,
    };

    // Dispatch the selection event

    const selectionEvent: NuclideSelectionEvent =
      new CustomEvent<NuclideSelection>(
        "nuclide-selected",
        {
          detail: selection,
          bubbles: true,
        },
      );

    chart.dispatchEvent(selectionEvent);

    // Display selection information

    console.log("Nuclear state selected:");

    console.table({
      symbol: selection.symbol,
      atomicNumber: selection.atomicNumber,
      massNumber: selection.massNumber,
      neutronNumber: selection.neutronNumber,
      stateIndex: selection.stateIndex,
      stateType: selection.stateType,
      dataStatus: selection.dataStatus,
    });

    console.log(
      "Basic data:",
      selection.basicNuclide,
    );

    if (selection.nuclearState !== undefined) {
      console.log(
        "Nuclear state data:",
        selection.nuclearState,
      );
    } else {
      console.info(
        "Detailed nuclear data is not available.",
      );
    }
  });
}
