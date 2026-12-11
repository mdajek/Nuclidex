
export type NuclideQuery =
  | {
      kind: "element";
      symbol: string;
    }
  | {
      kind: "mass";
      massNumber: number;
    }
  | {
      kind: "nuclide";
      symbol: string;
      massNumber: number;
      stateIndex: number | null;
    }
  | {
      kind: "coordinates";
      atomicNumber: number;
      massNumber: number;
    };

// Normalize element symbol

function normalizeSymbol(symbol: string): string {
  return (
    symbol.charAt(0).toUpperCase() +
    symbol.slice(1).toLowerCase()
  );
}

// Create a nuclide query

function createNuclideQuery(
  symbol: string,
  mass: string,
  state: string | undefined,
): NuclideQuery | null {
  const massNumber = Number(mass);

  const stateIndex =
    state === undefined
      ? null
      : state === "m"
        ? 1
        : Number(state.slice(1));

  if (
    !Number.isSafeInteger(massNumber) ||
    massNumber < 1 ||
    (
      stateIndex !== null &&
      (
        !Number.isSafeInteger(stateIndex) ||
        stateIndex < 1
      )
    )
  ) {
    return null;
  }

  return {
    kind: "nuclide",
    symbol: normalizeSymbol(symbol),
    massNumber,
    stateIndex,
  };
}

// Parse nuclide search query

export function parseNuclideQuery(
  input: string,
): NuclideQuery | null {
  const query = input
    .trim()
    .toLowerCase()
    .replace(/[–—−]/g, "-")
    .replace(/\s+/g, "");

  if (query.length === 0) {
    return null;
  }

  // Search by atomic and mass numbers
  // Examples: Z=54 A=135, 54,135

  const coordinates =
    query.match(
      /^z[=:]?(\d+)[,;]?a[=:]?(\d+)$/,
    ) ??
    query.match(
      /^(\d+)[,;](\d+)$/,
    );

  if (coordinates) {
    const atomicNumber = Number(coordinates[1]);
    const massNumber = Number(coordinates[2]);

    if (
      !Number.isSafeInteger(atomicNumber) ||
      !Number.isSafeInteger(massNumber) ||
      atomicNumber < 0 ||
      atomicNumber > 118 ||
      massNumber < 1 ||
      atomicNumber > massNumber
    ) {
      return null;
    }

    return {
      kind: "coordinates",
      atomicNumber,
      massNumber,
    };
  }

  // Search by element symbol
  // Example: Xe

  if (/^[a-z]{1,2}$/.test(query)) {
    return {
      kind: "element",
      symbol: normalizeSymbol(query),
    };
  }

  // Search by mass number
  // Example: 135

  if (/^\d+$/.test(query)) {
    const massNumber = Number(query);

    if (
      !Number.isSafeInteger(massNumber) ||
      massNumber < 1
    ) {
      return null;
    }

    return {
      kind: "mass",
      massNumber,
    };
  }

  // Symbol-first notation
  // Examples: Xe135, Xe-135, Xe-133m2

  const symbolFirst = query.match(
    /^([a-z]{1,2})-?(\d+)(m(?:[1-9]\d*)?)?$/,
  );

  if (symbolFirst) {
    const [, symbol = "", mass = "", state] =
      symbolFirst;

    return createNuclideQuery(
      symbol,
      mass,
      state,
    );
  }

  // Mass-first notation
  // Examples: 135Xe, 99mTc

  const massFirst = query.match(
    /^(\d+)(m(?:[1-9]\d*)?)?-?([a-z]{1,2})$/,
  );

  if (massFirst) {
    const [, mass = "", state, symbol = ""] =
      massFirst;

    return createNuclideQuery(
      symbol,
      mass,
      state,
    );
  }

  return null;
}
