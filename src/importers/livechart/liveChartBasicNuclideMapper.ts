import type {
    BasicNuclide
} from "../../types/basicNuclide.js";

import type {
    LiveChartCsvRow
} from "./liveChartCsvParser.js";

import {
    parseRequiredNumber
} from "./liveChartValueParser.js";

export function mapLiveChartBasicNuclides(
    rows: readonly LiveChartCsvRow[]
): BasicNuclide[] {

    const nuclides: BasicNuclide[] = [];

    const identifiers = new Set<string>();

    for (const row of rows) {

        const atomicNumber = parseRequiredNumber(
            row.z ?? "",
            "z"
        );

        const neutronNumber = parseRequiredNumber(
            row.n ?? "",
            "n"
        );

        // Validate proton and neutron numbers
        if (
            !Number.isSafeInteger(atomicNumber) ||
            !Number.isSafeInteger(neutronNumber) ||
            atomicNumber < 0 ||
            neutronNumber < 0
        ) {
            throw new Error(
                "Invalid proton or neutron number."
            );
        }

        // Skip records without a chemical element
        if (atomicNumber === 0) {
            continue;
        }

        const massNumber =
            atomicNumber + neutronNumber;

        if (!Number.isSafeInteger(massNumber)) {
            throw new Error(
                "Invalid mass number."
            );
        }

        // Validate the element symbol
        const rawSymbol = row.symbol?.trim() ?? "";

        if (!/^[a-zA-Z]{1,3}$/.test(rawSymbol)) {
            throw new Error(
                `Invalid element symbol: ${rawSymbol}`
            );
        }

        // Normalize the element symbol
        const symbol =
            rawSymbol.charAt(0).toUpperCase() +
            rawSymbol.slice(1).toLowerCase();

        // Create a unique identifier
        const identifier =
            `${atomicNumber}:${neutronNumber}`;

        if (identifiers.has(identifier)) {
            throw new Error(
                `Duplicate nuclide: ${identifier}`
            );
        }

        identifiers.add(identifier);

        nuclides.push({
            atomicNumber,
            neutronNumber,
            massNumber,
            symbol
        });
    }

    if (nuclides.length === 0) {
        throw new Error(
            "No basic nuclides were mapped."
        );
    }

    // Sort by proton and neutron numbers
    nuclides.sort(
        (a, b) =>
            a.atomicNumber - b.atomicNumber ||
            a.neutronNumber - b.neutronNumber
    );

    return nuclides;
}