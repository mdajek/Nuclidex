import { readFile } from "node:fs/promises";

import {
    parseLiveChartCsv
} from "../dist/importers/livechart/liveChartCsvParser.js";

import {
    mapLiveChartBasicNuclides
} from "../dist/importers/livechart/liveChartBasicNuclideMapper.js";

import {
    mapLiveChartGroundState
} from "../dist/importers/livechart/liveChartNuclideMapper.js";

const csv = await readFile(
    "data/raw/livechart/all_ground_states.csv",
    "utf8"
);

const rows = parseLiveChartCsv(csv);
const basicNuclides = mapLiveChartBasicNuclides(rows);

const nuclides = [];
const errors = [];

for (const row of rows) {
    if (Number(row.z) === 0) {
        continue;
    }

    try {
        nuclides.push(mapLiveChartGroundState(row));
    } catch (error) {
        errors.push({
            Z: row.z,
            N: row.n,
            symbol: row.symbol,
            message: error.message
        });
    }
}

console.log("\nGround state audit:");

console.table({
    elements: new Set(
        basicNuclides.map(n => n.atomicNumber)
    ).size,
    expectedNuclides: basicNuclides.length,
    mappedNuclides: nuclides.length,
    stable: nuclides.filter(
        n => n.stability === "stable"
    ).length,
    radioactive: nuclides.filter(
        n => n.stability === "radioactive"
    ).length,
    unknownStability: nuclides.filter(
        n => n.stability === undefined
    ).length,
    failed: errors.length
});

if (errors.length > 0) {
    console.error("\nFirst mapping errors:");
    console.table(errors.slice(0, 20));
    process.exitCode = 1;
} else {
    console.log("\nAll ground states mapped successfully.");
}
