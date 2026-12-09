import {
    readFile,
    writeFile,
    rename,
    stat
} from "node:fs/promises";

import {
    parseLiveChartCsv
} from "../dist/importers/livechart/liveChartCsvParser.js";

import {
    mapLiveChartBasicNuclides
} from "../dist/importers/livechart/liveChartBasicNuclideMapper.js";

const INPUT_PATH =
    "data/raw/livechart/all_ground_states.csv";

const OUTPUT_PATH =
    "data/nuclide-index.json";

console.log("Generating basic nuclide index...\n");

// Load source data
const csv = await readFile(
    INPUT_PATH,
    "utf8"
);

// Parse CSV
const rows = parseLiveChartCsv(csv);

// Map basic nuclide records
const nuclides = mapLiveChartBasicNuclides(rows);

// Create the index
const index = {
    schemaVersion: 1,

    generatedAt: new Date().toISOString(),

    sources: [
        {
            id: "iaea-livechart",
            name: "IAEA LiveChart of Nuclides",
            url: "https://nds.iaea.org/relnsd/vcharthtml/api_v0_guide.html"
        }
    ],

    nuclides
};

// Serialize the index
const json = JSON.stringify(
    index,
    null,
    4
);

// Write to a temporary file
const temporaryPath = `${OUTPUT_PATH}.tmp`;

await writeFile(
    temporaryPath,
    json + "\n",
    "utf8"
);

// Replace the previous index
await rename(
    temporaryPath,
    OUTPUT_PATH
);

// Calculate index statistics
const atomicNumbers = nuclides.map(
    nuclide => nuclide.atomicNumber
);

const neutronNumbers = nuclides.map(
    nuclide => nuclide.neutronNumber
);

const massNumbers = nuclides.map(
    nuclide => nuclide.massNumber
);

const elementCount = new Set(
    atomicNumbers
).size;

const fileInfo = await stat(OUTPUT_PATH);

// Display the summary
console.log("\nNuclide index generation summary:");

console.table({
    sourceRows: rows.length,
    elements: elementCount,
    nuclides: nuclides.length,

    minZ: Math.min(...atomicNumbers),
    maxZ: Math.max(...atomicNumbers),

    minN: Math.min(...neutronNumbers),
    maxN: Math.max(...neutronNumbers),

    minA: Math.min(...massNumbers),
    maxA: Math.max(...massNumbers),

    fileSizeKiB:
        (fileInfo.size / 1024).toFixed(2)
});

console.log(
    `\nIndex saved to: ${OUTPUT_PATH}`
);

console.log(
    "\nNuclide index generation completed."
);