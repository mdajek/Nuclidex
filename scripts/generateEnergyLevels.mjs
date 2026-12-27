import { readFile, mkdir, writeFile } from "node:fs/promises";

import {
    parseLiveChartCsv
} from "../dist/importers/livechart/liveChartCsvParser.js";

import {
    mapLiveChartBasicNuclides
} from "../dist/importers/livechart/liveChartBasicNuclideMapper.js";

import {
    mapLiveChartEnergyLevels
} from "../dist/importers/livechart/liveChartEnergyLevelMapper.js";

const SOURCE_DIR = "data/raw/livechart";
const OUTPUT_DIR = "data/import-preview";

await mkdir(`${OUTPUT_DIR}/levels`, { recursive: true });

const groundCsv = await readFile(
    `${SOURCE_DIR}/all_ground_states.csv`,
    "utf8"
);

const isotopes = mapLiveChartBasicNuclides(
    parseLiveChartCsv(groundCsv)
);

const summary = {
    expected: isotopes.length,
    converted: 0,
    noData: 0,
    energyLevels: 0,
    failed: 0
};

const entries = [];
const errors = [];

for (const [index, isotope] of isotopes.entries()) {

    const identifier =
        `${isotope.massNumber}${isotope.symbol.toLowerCase()}`;

    const sourcePath =
        `${SOURCE_DIR}/${identifier}_levels.csv`;

    const entry = {
        identifier,
        atomicNumber: isotope.atomicNumber,
        massNumber: isotope.massNumber,
        symbol: isotope.symbol
    };

    try {
        let csv;

        try {
            csv = await readFile(sourcePath, "utf8");
        } catch (error) {
            if (error.code !== "ENOENT") {
                throw error;
            }

            const marker = JSON.parse(
                await readFile(
                    `${sourcePath}.no-data.json`,
                    "utf8"
                )
            );

            if (
                marker.identifier !== identifier ||
                marker.responseCode !== 0 ||
                marker.fieldGroup !== "levels"
            ) {
                throw new Error("Invalid no-data marker.");
            }

            entries.push({
                ...entry,
                status: "no-data",
                count: 0
            });

            summary.noData++;
            continue;
        }

        const levels = mapLiveChartEnergyLevels(
            parseLiveChartCsv(csv)
        );

        if (
            levels.length === 0 ||
            !levels.every(level =>
                level.atomicNumber === isotope.atomicNumber &&
                level.massNumber === isotope.massNumber
            )
        ) {
            throw new Error("Invalid energy level records.");
        }

        if (
            new Set(levels.map(level => level.levelIndex)).size
            !== levels.length
        ) {
            throw new Error("Duplicate energy levels.");
        }

        const path = `levels/${identifier}.json`;

        await writeFile(
            `${OUTPUT_DIR}/${path}`,
            JSON.stringify(levels),
            "utf8"
        );

        entries.push({
            ...entry,
            status: "available",
            path,
            count: levels.length
        });

        summary.converted++;
        summary.energyLevels += levels.length;

    } catch (error) {
        summary.failed++;

        errors.push({
            identifier,
            message: String(error)
        });
    }

    if ((index + 1) % 250 === 0) {
        console.log(`${index + 1}/${isotopes.length}`);
    }
}

await writeFile(
    `${OUTPUT_DIR}/energy-levels-index.json`,
    JSON.stringify({
        schemaVersion: 1,
        generatedAt: new Date().toISOString(),
        summary,
        entries,
        errors
    }, null, 2),
    "utf8"
);

console.table(summary);

if (summary.failed > 0) {
    console.table(errors.slice(0, 20));
    process.exitCode = 1;
}
