import { readFile } from "node:fs/promises";

import {
    parseLiveChartCsv
} from "../dist/importers/livechart/liveChartCsvParser.js";

import {
    discoverLiveChartIsotopes
} from "../dist/importers/livechart/liveChartIsotopeDiscovery.js";

import {
    mapLiveChartGroundState
} from "../dist/importers/livechart/liveChartNuclideMapper.js";

const ELEMENT = {
    atomicNumber: 54,
    symbol: "Xe",
    name: "Xenon"
};

const INPUT_FILE =
    "data/raw/livechart/all_ground_states.csv";

async function main() {
    // Load source data
    const csv = await readFile(INPUT_FILE, "utf8");

    const rows = parseLiveChartCsv(csv);

    // Discover xenon isotopes
    const isotopes = discoverLiveChartIsotopes(
        rows,
        ELEMENT
    );

    const nuclides = [];
    const errors = [];

    console.log("Importing xenon ground states...");

    // Map individual ground states
    for (const isotope of isotopes) {
        try {
            const nuclide = mapLiveChartGroundState(
                isotope.groundStateRow
            );

            nuclides.push(nuclide);

        } catch (error) {
            errors.push({
                isotope: isotope.apiIdentifier,
                message: error instanceof Error
                    ? error.message
                    : String(error)
            });
        }
    }

    // Display successfully mapped nuclides
    console.log("\nMapped xenon ground states:");

    console.table(nuclides.map(nuclide => ({
        A: nuclide.massNumber,
        N: nuclide.massNumber - nuclide.atomicNumber,
        stability: nuclide.stability ?? "unknown",
        spinParity: nuclide.spinParity,
        halfLife: nuclide.halfLifeOriginal?.value,
        unit: nuclide.halfLifeOriginal?.unit,
        atomicMassU: nuclide.atomicMassU?.value,
        decays: nuclide.decays?.map(
            decay => decay.sourceMode ?? decay.mode
        ).join(", ")
    })));

    // Calculate statistics
    const stable = nuclides.filter(
        nuclide => nuclide.stability === "stable"
    );

    const radioactive = nuclides.filter(
        nuclide => nuclide.stability === "radioactive"
    );

    const unknown = nuclides.filter(
        nuclide => nuclide.stability === undefined
    );

    // Display import summary
    console.log("\nImport summary:");

    console.table({
        discovered: isotopes.length,
        imported: nuclides.length,
        stable: stable.length,
        radioactive: radioactive.length,
        unknown: unknown.length,
        failed: errors.length
    });

    // Display import errors
    if (errors.length > 0) {
        console.error("\nGround state import errors:");
        console.table(errors);

        process.exitCode = 1;
    } else {
        console.log(
            "\nAll xenon ground states imported successfully."
        );
    }
}

main().catch(error => {
    console.error("Xenon ground state import failed:");
    console.error(error);

    process.exitCode = 1;
});