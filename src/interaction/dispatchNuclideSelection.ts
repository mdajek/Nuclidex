
import type {
  NuclideSelection,
  NuclideSelectionEvent,
} from "../types/nuclideSelection.js";

// Dispatch a nuclide selection event

export function dispatchNuclideSelection(
  selection: NuclideSelection,
): void {
  const chart =
    document.getElementById("nuclide-chart");

  if (!chart) {
    throw new Error("Nuclide chart not found.");
  }

  const selectionEvent: NuclideSelectionEvent =
    new CustomEvent<NuclideSelection>(
      "nuclide-selected",
      {
        detail: selection,
        bubbles: true,
      },
    );

  chart.dispatchEvent(selectionEvent);
}
