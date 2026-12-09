import { readFile, mkdir, writeFile } from "node:fs/promises";
import { setTimeout as delay } from "node:timers/promises";
import { join } from "node:path";

import {
    fetchLiveChartData
} from "../dist/importers/livechart/liveChartClient.js";

import {
    parseLiveChartCsv
} from "../dist/importers/livechart/liveChartCsvParser.js";

import {
    discoverLiveChartIsotopes
} from "../dist/importers/livechart/liveChartIsotopeDiscovery.js";

import {
    mapLiveChartEnergyLevels
} from "../dist/importers/livechart/liveChartEnergyLevelMapper.js";

const ELEMENT = {
    atomicNumber: 54,
    symbol: "Xe",
    name: "Xenon"
};

const DATA_DIRECTORY = "data/raw/livechart";
const REQUEST_DELAY_MS = 500;

async function loadEnergyLevels(isotope) {
    const filePath = join(
        DATA_DIRECTORY,
        `${isotope.apiIdentifier}_levels.csv`
    );

    // Try loading previously downloaded data
    try {
        const csv = await readFile(filePath, "utf8");

        return {
            csv,
            source: "cache"
        };

    } catch (error) {
        if (error.code !== "ENOENT") {
            throw error;
        }
    }

    // Download missing data
    await delay(REQUEST_DELAY_MS);

    const csv = await fetchLiveChartData(
        "levels",
        isotope.apiIdentifier
    );

    // Validate CSV before saving
    const rows = parseLiveChartCsv(csv);

    if (!rows.every(row =>
        Number(row.z) === isotope.atomicNumber &&
        Number(row.n) === isotope.neutronNumber
    )) {
        throw new Error("Unexpected nuclide identification.");
    }

    await writeFile(filePath, csv, "utf8");

    return {
        csv,
        source: "api"
    };
}

async function main() {
    await mkdir(DATA_DIRECTORY, {
        recursive: true
    });

    const groundStateCsv = await readFile(
        join(DATA_DIRECTORY, "all_ground_states.csv"),
        "utf8"
    );

    const groundRows = parseLiveChartCsv(groundStateCsv);

    const isotopes = discoverLiveChartIsotopes(
        groundRows,
        ELEMENT
    );

    const energyLevels = [];
    const results = [];
    const errors = [];

    console.log("Importing xenon energy levels...");

    for (const [index, isotope] of isotopes.entries()) {
        let stage = "loading";

        console.log(
            `[${index + 1}/${isotopes.length}] ` +
            `Processing Xe-${isotope.massNumber}...`
        );

        try {
            const { csv, source } =
                await loadEnergyLevels(isotope);

            stage = "parsing";

            const rows = parseLiveChartCsv(csv);

            stage = "mapping";

            const levels = mapLiveChartEnergyLevels(rows);

            stage = "validation";

            if (!levels.every(level =>
                level.atomicNumber === isotope.atomicNumber &&
                level.massNumber === isotope.massNumber
            )) {
                throw new Error("Unexpected energy level identification.");
            }

            energyLevels.push(...levels);

            results.push({
                isotope: isotope.apiIdentifier,
                levels: levels.length,
                source
            });

        } catch (error) {
            errors.push({
                isotope: isotope.apiIdentifier,
                stage,
                message: error instanceof Error
                    ? error.message
                    : String(error)
            });
        }
    }

    console.log("\nImported energy levels:");
    console.table(results);

    console.log("\nImport summary:");

    console.table({
        discoveredIsotopes: isotopes.length,
        importedIsotopes: results.length,
        totalEnergyLevels: energyLevels.length,
        loadedFromCache: results.filter(
            result => result.source === "cache"
        ).length,
        loadedFromApi: results.filter(
            result => result.source === "api"
        ).length,
        failed: errors.length
    });

    if (errors.length > 0) {
        console.error("\nEnergy level import errors:");
        console.table(errors);

        process.exitCode = 1;
    } else {
        console.log(
            "\nAll xenon energy levels imported successfully."
        );
    }
}

main().catch(error => {
    console.error("Xenon energy level import failed:");
    console.error(error);

    process.exitCode = 1;
});