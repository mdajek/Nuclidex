import assert from "node:assert/strict";
import { mkdir, writeFile } from "node:fs/promises";

import {
    fetchLiveChartData
} from "../dist/importers/livechart/liveChartClient.js";

import {
    parseLiveChartCsv
} from "../dist/importers/livechart/liveChartCsvParser.js";

import {
    discoverLiveChartIsotopes
} from "../dist/importers/livechart/liveChartIsotopeDiscovery.js";

const ELEMENT = {
    atomicNumber: 54,
    symbol: "Xe",
    name: "Xenon"
};

const OUTPUT_DIRECTORY = "data/raw/livechart";

async function main() {
    try {
        console.log("Fetching all LiveChart ground states...");

        const csv = await fetchLiveChartData(
            "ground_states",
            "all"
        );

        const rows = parseLiveChartCsv(csv);

        console.log("Total ground state records:", rows.length);

        const isotopes = discoverLiveChartIsotopes(
            rows,
            ELEMENT
        );

        // Basic discovery checks
        assert.ok(isotopes.every(isotope =>
            isotope.atomicNumber === ELEMENT.atomicNumber
        ));

        assert.ok(isotopes.some(isotope =>
            isotope.massNumber === 135
        ));

        // Save raw source data
        await mkdir(OUTPUT_DIRECTORY, {
            recursive: true
        });

        await writeFile(
            `${OUTPUT_DIRECTORY}/all_ground_states.csv`,
            csv,
            "utf8"
        );

        console.log(`\nDiscovered ${ELEMENT.name} isotopes:`);

        console.table(isotopes.map(isotope => ({
            Z: isotope.atomicNumber,
            N: isotope.neutronNumber,
            A: isotope.massNumber,
            symbol: isotope.symbol,
            apiIdentifier: isotope.apiIdentifier
        })));

        console.log("Total isotopes:", isotopes.length);

        console.log(
            "\nSaved: data/raw/livechart/all_ground_states.csv"
        );

        console.log(
            "Isotope discovery completed successfully."
        );

    } catch (error) {
        console.error("Isotope discovery failed:");
        console.error(error);

        process.exitCode = 1;
    }
}

main();