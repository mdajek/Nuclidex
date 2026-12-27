import { readFile, mkdir, writeFile, rename } from "node:fs/promises";

import {
    parseLiveChartCsv
} from "../dist/importers/livechart/liveChartCsvParser.js";

import {
    mapLiveChartBasicNuclides
} from "../dist/importers/livechart/liveChartBasicNuclideMapper.js";

import {
    mapLiveChartGroundState
} from "../dist/importers/livechart/liveChartNuclideMapper.js";

const INPUT_PATH =
    "data/raw/livechart/all_ground_states.csv";

const OUTPUT_DIR = "data/import-preview";

const OUTPUT_PATH =
    `${OUTPUT_DIR}/ground-states.json`;

const csv = await readFile(INPUT_PATH, "utf8");

const rows = parseLiveChartCsv(csv);

const basicNuclides = mapLiveChartBasicNuclides(rows);

const expected = new Set(
    basicNuclides.map(nuclide =>
        `${nuclide.atomicNumber}:${nuclide.massNumber}`
    )
);

const nuclides = [];
const errors = [];

for (const row of rows) {
    if (Number(row.z) === 0) {
        continue;
    }

    try {
        const nuclide = mapLiveChartGroundState(row);

        const identifier =
            `${nuclide.atomicNumber}:${nuclide.massNumber}`;

        if (nuclide.stateIndex !== 0) {
            throw new Error("Not a ground state.");
        }

        if (!expected.delete(identifier)) {
            throw new Error("Unexpected or duplicate record.");
        }

        nuclides.push(nuclide);

    } catch (error) {
        errors.push({
            z: row.z,
            n: row.n,
            message: String(error)
        });
    }
}

console.table({
    expected: basicNuclides.length,
    imported: nuclides.length,
    missing: expected.size,
    failed: errors.length
});

await mkdir(OUTPUT_DIR, { recursive: true });

await writeFile(
    `${OUTPUT_DIR}/ground-states-issues.json`,
    JSON.stringify(errors, null, 4) + "\n",
    "utf8"
);

if (errors.length > 0 || expected.size > 0) {
    throw new Error("Ground state validation failed.");
}

const dataset = {
    schemaVersion: 1,
    generatedAt: new Date().toISOString(),
    nuclides
};

await writeFile(
    `${OUTPUT_PATH}.tmp`,
    JSON.stringify(dataset, null, 4) + "\n",
    "utf8"
);

await rename(`${OUTPUT_PATH}.tmp`, OUTPUT_PATH);

console.log(`Ground states saved to: ${OUTPUT_PATH}`);
