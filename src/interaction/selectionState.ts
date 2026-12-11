
import type { NuclideSelection } from "../types/nuclideSelection.js";

let currentSelection: NuclideSelection | null = null;

// Retrieve the current selection

export function getCurrentSelection(): NuclideSelection | null {
  return currentSelection;
}

// Store the current selection

export function setCurrentSelection(
  selection: NuclideSelection,
): void {
  currentSelection = selection;
}

// Clear the current selection

export function clearCurrentSelection(): void {
  currentSelection = null;
}
