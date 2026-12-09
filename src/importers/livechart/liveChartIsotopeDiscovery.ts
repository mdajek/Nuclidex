import type { Element } from "../../types/element.js";

import type {
    LiveChartCsvRow
} from "./liveChartCsvParser.js";

import {
    parseRequiredNumber
} from "./liveChartValueParser.js";

export interface DiscoveredIsotope {
    atomicNumber: number;
    neutronNumber: number;
    massNumber: number;
    symbol: string;
    apiIdentifier: string;
    groundStateRow: LiveChartCsvRow;
}

export function discoverLiveChartIsotopes(
    rows: LiveChartCsvRow[],
    element: Element
): DiscoveredIsotope[] {
    const isotopes: DiscoveredIsotope[] = [];
    const massNumbers = new Set<number>();

    for (const row of rows) {
        const atomicNumber = parseRequiredNumber(row.z, "z");

        if (atomicNumber !== element.atomicNumber) {
            continue;
        }

        const neutronNumber = parseRequiredNumber(row.n, "n");
        const massNumber = atomicNumber + neutronNumber;

        if (
            !Number.isSafeInteger(atomicNumber) ||
            !Number.isSafeInteger(neutronNumber) ||
            !Number.isSafeInteger(massNumber) ||
            atomicNumber < 1 ||
            neutronNumber < 0
        ) {
            throw new Error("Invalid isotope identification.");
        }

        const symbol = row.symbol?.trim();

        if (
            !symbol ||
            symbol.toLowerCase() !== element.symbol.toLowerCase()
        ) {
            throw new Error("Unexpected element symbol.");
        }

        if (massNumbers.has(massNumber)) {
            throw new Error(
                `Duplicate isotope: ${massNumber}${symbol}`
            );
        }

        const isotope: DiscoveredIsotope = {
            atomicNumber,
            neutronNumber,
            massNumber,
            symbol,
            apiIdentifier: `${massNumber}${symbol.toLowerCase()}`,
            groundStateRow: row
        };

        isotopes.push(isotope);
        massNumbers.add(massNumber);
    }

    if (isotopes.length === 0) {
        throw new Error(
            `No isotopes found for ${element.symbol}.`
        );
    }

    return isotopes.sort(
        (a, b) => a.massNumber - b.massNumber
    );
}