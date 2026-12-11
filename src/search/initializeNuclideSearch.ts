
import type { NuclearDataRepository } from "../data/nuclearDataRepository.js";
import type { NuclideSelection } from "../types/nuclideSelection.js";

import { parseNuclideQuery } from "./parseNuclideQuery.js";
import { findNuclides } from "./findNuclides.js";
import { centerChartOnNuclide } from "../interaction/centerChartOnNuclide.js";
import { dispatchNuclideSelection } from "../interaction/dispatchNuclideSelection.js";

const MAX_SEARCH_RESULTS = 20;

// Retrieve required search elements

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

// Initialize nuclide search

export function initializeNuclideSearch(
  repository: NuclearDataRepository,
): void {
  const searchContainer =
    getRequiredElement<HTMLElement>(
      "#nuclide-search",
    );

  const form =
    getRequiredElement<HTMLFormElement>(
      "#nuclide-search-form",
    );

  const input =
    getRequiredElement<HTMLInputElement>(
      "#nuclide-search-input",
    );

  const results =
    getRequiredElement<HTMLDivElement>(
      "#nuclide-search-results",
    );

  const status =
    getRequiredElement<HTMLElement>(
      "#nuclide-search-status",
    );

  // Format the nuclear state designation

  function formatDesignation(
    selection: NuclideSelection,
  ): string {
    const designation =
      `${selection.symbol}-${selection.massNumber}`;

    if (selection.stateIndex === 0) {
      return designation;
    }

    const isomers = repository.getIsomers(
      selection.atomicNumber,
      selection.massNumber,
    );

    const suffix =
      isomers.length === 1 &&
      selection.stateIndex === 1
        ? "m"
        : `m${selection.stateIndex}`;

    return `${designation}${suffix}`;
  }

  // Hide search results

  function hideResults(): void {
    results.hidden = true;
    results.replaceChildren();
  }

  // Handle a selected search result

  function selectResult(
    selection: NuclideSelection,
  ): void {
    const designation =
      formatDesignation(selection);

    input.value = designation;

    hideResults();

    status.textContent =
      `Selected: ${designation}`;

    const centered =
      centerChartOnNuclide(selection);

        if (!centered) {
      status.textContent =
        `Unable to locate ${designation} on the chart.`;

      return;
    }

    // Dispatch the selection event

    dispatchNuclideSelection(selection);

    console.log("Search result selected:");
    console.log(selection);

    input.focus({ preventScroll: true });
  }

  // Format nuclear state information

  function formatStateInformation(
    selection: NuclideSelection,
  ): string {
    if (selection.dataStatus === "basic-only") {
      return "Ground state · Basic data only";
    }

    if (selection.stateIndex === 0) {
      return "Ground state · Detailed data available";
    }

    const energy =
      selection.nuclearState?.excitationEnergyKeV;

    if (energy === undefined) {
      return "Isomer · Excitation energy unavailable";
    }

    const qualifiers = {
      approximate: "≈",
      "greater-than": ">",
      "less-than": "<",
      "greater-than-or-equal": "≥",
      "less-than-or-equal": "≤",
    };

    const qualifier = energy.qualifier
      ? qualifiers[energy.qualifier]
      : "";

    const estimated = energy.estimated
      ? " (estimated)"
      : "";

    return (
      `Isomer · ${qualifier}${energy.value} keV` +
      estimated
    );
  }

  // Create an individual search result

  function createSearchResult(
    selection: NuclideSelection,
  ): HTMLButtonElement {
    const button =
      document.createElement("button");

    button.type = "button";
    button.className = "nuclide-search-result";

    button.dataset.atomicNumber =
      String(selection.atomicNumber);

    button.dataset.massNumber =
      String(selection.massNumber);

    button.dataset.stateIndex =
      String(selection.stateIndex);

    // Nuclear state designation

    const designation =
      document.createElement("span");

    designation.className =
      "nuclide-search-result-designation";

    designation.textContent =
      formatDesignation(selection);

    // Nuclear coordinates

    const coordinates =
      document.createElement("span");

    coordinates.className =
      "nuclide-search-result-coordinates";

    coordinates.textContent =
      `Z = ${selection.atomicNumber} · ` +
      `N = ${selection.neutronNumber}`;

    // Nuclear state information

    const dataStatus =
      document.createElement("span");

    dataStatus.className =
      "nuclide-search-result-status";

    dataStatus.textContent =
      formatStateInformation(selection);

    dataStatus.dataset.status =
      selection.dataStatus;

    button.append(
      designation,
      coordinates,
      dataStatus,
    );

    button.addEventListener("click", () => {
      selectResult(selection);
    });

    return button;
  }

  // Render search results

  function renderResults(
    matches: readonly NuclideSelection[],
  ): void {
    results.replaceChildren();

    if (matches.length === 0) {
      hideResults();

      status.textContent =
        "No matching nuclear states found.";

      return;
    }

    const fragment =
      document.createDocumentFragment();

    const visibleMatches =
      matches.slice(0, MAX_SEARCH_RESULTS);

    for (const selection of visibleMatches) {
      fragment.appendChild(
        createSearchResult(selection),
      );
    }

    results.appendChild(fragment);
    results.hidden = false;

    status.textContent =
      matches.length > MAX_SEARCH_RESULTS
        ? `Showing ${MAX_SEARCH_RESULTS} of ${matches.length} results.`
        : `${matches.length} ${
            matches.length === 1
              ? "result"
              : "results"
          } found.`;
  }

  // Execute nuclide search

  function executeSearch(
    exact: boolean,
  ): void {
    const value = input.value.trim();

    if (value.length === 0) {
      hideResults();
      status.textContent = "";
      return;
    }

    // Allow intermediate search input

    const normalizedValue = exact
      ? value
      : value.replace(/[-–—−]\s*$/, "");

    const query =
      parseNuclideQuery(normalizedValue);

    if (query === null) {
      hideResults();

      status.textContent = exact
        ? "Enter a valid nuclide notation."
        : "";

      return;
    }

    // Retrieve matching nuclear states

    const matches = findNuclides(
      repository,
      query,
      exact ? "exact" : "prefix",
    );

    // Select a single exact match

    if (
      exact &&
      matches.length === 1 &&
      matches[0] !== undefined
    ) {
      selectResult(matches[0]);
      return;
    }

    renderResults(matches);
  }

  // Dynamic search suggestions

  input.addEventListener("input", () => {
    executeSearch(false);
  });

  // Search submission

  form.addEventListener("submit", event => {
    event.preventDefault();

    executeSearch(true);
  });

  // Close results using Escape

  searchContainer.addEventListener(
    "keydown",
    event => {
      if (event.key === "Escape") {
        hideResults();
        status.textContent = "";
        input.focus();
      }
    },
  );

  // Close results when clicking outside

  document.addEventListener("click", event => {
    if (
      event.target instanceof Node &&
      !searchContainer.contains(event.target)
    ) {
      hideResults();
    }
  });
}
