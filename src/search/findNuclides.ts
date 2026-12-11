
import type { NuclearDataRepository } from "../data/nuclearDataRepository.js";
import type { BasicNuclide } from "../types/basicNuclide.js";
import type { Nuclide } from "../types/nuclide.js";
import type { NuclideSelection } from "../types/nuclideSelection.js";
import type { NuclideQuery } from "./parseNuclideQuery.js";

export type SearchMode =
  | "exact"
  | "prefix";

// Create a search result

function createSelection(
  basicNuclide: BasicNuclide,
  nuclearState: Nuclide | undefined,
  stateIndex: number,
): NuclideSelection {
  return {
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
}

// Find matching nuclear states

export function findNuclides(
  repository: NuclearDataRepository,
  query: NuclideQuery,
  mode: SearchMode = "exact",
): NuclideSelection[] {
  const nuclides =
    repository.getAllBasicNuclides();

  // Match element symbols

  function matchesSymbol(
    symbol: string,
    requestedSymbol: string,
  ): boolean {
    const actual = symbol.toLowerCase();
    const requested = requestedSymbol.toLowerCase();

    return mode === "prefix"
      ? actual.startsWith(requested)
      : actual === requested;
  }

  // Match mass numbers

  function matchesMassNumber(
    massNumber: number,
    requestedMassNumber: number,
  ): boolean {
    return mode === "prefix"
      ? String(massNumber).startsWith(
          String(requestedMassNumber),
        )
      : massNumber === requestedMassNumber;
  }

  // Filter basic nuclides

  const matches = nuclides.filter(nuclide => {
    switch (query.kind) {
      case "element":
        return matchesSymbol(
          nuclide.symbol,
          query.symbol,
        );

      case "mass":
        return matchesMassNumber(
          nuclide.massNumber,
          query.massNumber,
        );

      case "nuclide":
        return (
          nuclide.symbol.toLowerCase() ===
            query.symbol.toLowerCase() &&
          matchesMassNumber(
            nuclide.massNumber,
            query.massNumber,
          )
        );

      case "coordinates":
        return (
          nuclide.atomicNumber ===
            query.atomicNumber &&
          nuclide.massNumber ===
            query.massNumber
        );
    }
  });

  // Determine the requested isomer index

  const requestedStateIndex =
    query.kind === "nuclide"
      ? query.stateIndex
      : null;

  const results: NuclideSelection[] = [];

  // Retrieve ground states and isomers

  for (const basicNuclide of matches) {
    const atomicNumber =
      basicNuclide.atomicNumber;

    const massNumber =
      basicNuclide.massNumber;

    // Include the ground state

    if (requestedStateIndex === null) {
      const groundState =
        repository.getGroundState(
          atomicNumber,
          massNumber,
        );

      results.push(
        createSelection(
          basicNuclide,
          groundState,
          0,
        ),
      );
    }

    // Include matching isomers

    const isomers = repository.getIsomers(
      atomicNumber,
      massNumber,
    );

    for (const isomer of isomers) {
      if (
        requestedStateIndex !== null &&
        isomer.stateIndex !== requestedStateIndex
      ) {
        continue;
      }

      results.push(
        createSelection(
          basicNuclide,
          isomer,
          isomer.stateIndex,
        ),
      );
    }
  }

  // Sort search results

  results.sort(
    (a, b) =>
      a.atomicNumber - b.atomicNumber ||
      a.massNumber - b.massNumber ||
      a.stateIndex - b.stateIndex,
  );

  return results;
}
