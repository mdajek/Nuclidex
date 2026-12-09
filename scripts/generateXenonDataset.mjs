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
    discoverLiveChartIsotopes
} from "../dist/importers/livechart/liveChartIsotopeDiscovery.js";

import {
    mapLiveChartEnergyLevels
} from "../dist/importers/livechart/liveChartEnergyLevelMapper.js";

import {
    parseNubaseStates
} from "../dist/importers/nubase/nubaseParser.js";

import {
    NUBASE_VERSION,
    NUBASE_URL
} from "../dist/importers/nubase/nubaseClient.js";

import {
    buildXenonDataset
} from "../dist/importers/xenonDatasetBuilder.js";

const OUTPUT_PATH = "data/nuclidex.json";

const ISSUES_PATH =
    "data/raw/xenon-integration-issues.json";

const element = {
    atomicNumber: 54,
    symbol: "Xe",
    name: "Xenon"
};

console.log("Generating xenon dataset...\n");

// Load LiveChart ground states
const groundCsv = await readFile(
    "data/raw/livechart/all_ground_states.csv",
    "utf8"
);

const isotopes = discoverLiveChartIsotopes(
    parseLiveChartCsv(groundCsv),
    element
);

if (isotopes.length === 0) {
    throw new Error(
        "No xenon isotopes found."
    );
}

console.log(
    `Discovered isotopes: ${isotopes.length}`
);

// Load energy levels
const levelsByMass = new Map();

for (const isotope of isotopes) {

    const massNumber = isotope.massNumber;

    const levelsCsv = await readFile(
        `data/raw/livechart/${massNumber}xe_levels.csv`,
        "utf8"
    );

    const levels = mapLiveChartEnergyLevels(
        parseLiveChartCsv(levelsCsv)
    );

    levelsByMass.set(
        massNumber,
        levels
    );

    console.log(
        `Xe-${massNumber}: ${levels.length} energy levels`
    );
}

// Load NUBASE states
const nubaseText = await readFile(
    "data/raw/nubase/nubase.mas26",
    "utf8"
);

const nubaseStates = parseNubaseStates(
    nubaseText,
    element.atomicNumber
);

console.log(
    `\nNUBASE states: ${nubaseStates.length}`
);

// Build integrated xenon dataset
const result = buildXenonDataset(
    isotopes,
    levelsByMass,
    nubaseStates
);

// Create the final dataset
const dataset = {
    schemaVersion: 1,

    generatedAt: new Date().toISOString(),

    elements: [element],

    nuclides: result.nuclides,

    energyLevels: result.energyLevels,

    sources: [
        {
            id: "iaea-livechart",
            name: "IAEA LiveChart of Nuclides",
            url: "https://nds.iaea.org/relnsd/vcharthtml/api_v0_guide.html"
        },
        {
            id: `nubase-${NUBASE_VERSION}`,
            name: `NUBASE${NUBASE_VERSION}`,
            version: NUBASE_VERSION,
            url: NUBASE_URL
        }
    ]
};

// Serialize the dataset
const json = JSON.stringify(
    dataset,
    null,
    4
);

// Preserve integration issues
await writeFile(
    ISSUES_PATH,
    JSON.stringify(result.issues, null, 4) + "\n",
    "utf8"
);

// Write the dataset to a temporary file
const temporaryPath = `${OUTPUT_PATH}.tmp`;

await writeFile(
    temporaryPath,
    json + "\n",
    "utf8"
);

// Replace the dataset after successful writing
await rename(
    temporaryPath,
    OUTPUT_PATH
);

// Determine file size
const fileInfo = await stat(OUTPUT_PATH);

const groundStates = dataset.nuclides.filter(
    nuclide => nuclide.stateIndex === 0
);

const isomers = dataset.nuclides.filter(
    nuclide => nuclide.stateIndex > 0
);

const standaloneIsomers = isomers.filter(
    nuclide => nuclide.levelIndex === undefined
);

// Print the final summary
console.log("\nDataset generation summary:");

console.table({
    elements: dataset.elements.length,
    groundStates: groundStates.length,
    isomers: isomers.length,
    matchedIsomers:
        isomers.length - standaloneIsomers.length,
    standaloneIsomers: standaloneIsomers.length,
    totalNuclides: dataset.nuclides.length,
    energyLevels: dataset.energyLevels.length,
    sources: dataset.sources.length,
    integrationIssues: result.issues.length,
    fileSizeMiB:
        (fileInfo.size / 1024 ** 2).toFixed(2)
});

console.log(
    `\nIntegration report: ${ISSUES_PATH}`
);

console.log(
    `Dataset saved to: ${OUTPUT_PATH}`
);

console.log(
    "\nXenon dataset generation completed."
);