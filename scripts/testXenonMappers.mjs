import assert from "node:assert/strict";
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

import {
    mapLiveChartEnergyLevels
} from "../dist/importers/livechart/liveChartEnergyLevelMapper.js";

import {
    mapLiveChartIsomers
} from "../dist/importers/livechart/liveChartIsomerMapper.js";

import {
    parseNubaseStates
} from "../dist/importers/nubase/nubaseParser.js";

import {
    matchNubaseIsomer
} from "../dist/importers/nubase/nubaseIsomerMatcher.js";

import {
    mergeMatchedIsomer
} from "../dist/importers/isomerMerger.js";

import {
    mapNubaseStandaloneIsomer
} from "../dist/importers/nubase/nubaseStandaloneIsomerMapper.js";

const element = {
    atomicNumber: 54,
    symbol: "Xe",
    name: "Xenon"
};

// Load LiveChart ground states
const groundCsv = await readFile(
    "data/raw/livechart/all_ground_states.csv",
    "utf8"
);

const isotopes = discoverLiveChartIsotopes(
    parseLiveChartCsv(groundCsv),
    element
);

// Verify isotope discovery
assert.equal(isotopes.length, 43);
assert.equal(isotopes[0].massNumber, 108);
assert.equal(isotopes.at(-1).massNumber, 150);

// Load NUBASE isomers
const nubaseText = await readFile(
    "data/raw/nubase/nubase.mas26",
    "utf8"
);

const nubaseStates = parseNubaseStates(
    nubaseText,
    element.atomicNumber
);

assert.equal(nubaseStates.length, 15);

// Expected matches from previous data analysis
const expectedMatches = new Map([
    ["113Xem", 3],
    ["123Xem", 3],
    ["125Xem", 2],
    ["125Xen", 4],
    ["127Xem", 2],
    ["128Xem", 72],
    ["129Xem", 2],
    ["131Xem", 2],
    ["132Xem", 30],
    ["133Xem", 1],
    ["134Xem", 7],
    ["134Xen", 29],
    ["135Xem", 2],
    ["136Xem", 3]
]);

const nuclides = [];
const energyLevels = [];
const integrationIssues = [];

let groundStateCount = 0;
let matchedIsomerCount = 0;
let standaloneIsomerCount = 0;

// Process all xenon isotopes
for (const isotope of isotopes) {
    const massNumber = isotope.massNumber;

    const groundState = mapLiveChartGroundState(
        isotope.groundStateRow
    );

    const levelsCsv = await readFile(
        `data/raw/livechart/${massNumber}xe_levels.csv`,
        "utf8"
    );

    const levels = mapLiveChartEnergyLevels(
        parseLiveChartCsv(levelsCsv)
    );

    const states = nubaseStates.filter(
        state => state.massNumber === massNumber
    );

    const assignments = [];
    const matchedStates = [];
    const standaloneStates = [];

    // Verify isomer matches
    for (const state of states) {
        const match = matchNubaseIsomer(
            state,
            levels
        );

        if (state.designation === "133Xen") {
            assert.equal(
                match.status,
                "unmatched"
            );

            standaloneStates.push(state);
            continue;
        }

        assert.ok(
            expectedMatches.has(state.designation),
            `Unexpected isomer: ${state.designation}`
        );

        assert.equal(
            match.status,
            "candidate",
            state.designation
        );

        assert.equal(
            match.candidates.length,
            1
        );

        const levelIndex =
            match.candidates[0].level.levelIndex;

        assert.equal(
            levelIndex,
            expectedMatches.get(state.designation)
        );

        assignments.push({
            levelIndex,
            stateIndex: state.sourceStateCode
        });

        matchedStates.push(state);
    }

    // Reject duplicate level assignments
    assert.equal(
        new Set(
            assignments.map(
                assignment => assignment.levelIndex
            )
        ).size,
        assignments.length
    );

    // Map ground state and confirmed isomers
    const mapped = mapLiveChartIsomers(
        groundState,
        levels,
        assignments
    );

    energyLevels.push(...mapped.energyLevels);

    const originalLevels = structuredClone(
        mapped.energyLevels
    );

    // Integrate mapped nuclear states
    for (const nuclide of mapped.nuclides) {
        if (nuclide.stateIndex === 0) {
            nuclides.push(nuclide);
            groundStateCount++;
            continue;
        }

        const state = matchedStates.find(
            state =>
                state.sourceStateCode ===
                nuclide.stateIndex
        );

        assert.ok(state);

        const result = mergeMatchedIsomer(
            nuclide,
            state
        );

        nuclides.push(result.nuclide);
        integrationIssues.push(...result.issues);

        matchedIsomerCount++;
    }

    // Map standalone NUBASE isomers
    for (const state of standaloneStates) {
        const result =
            mapNubaseStandaloneIsomer(state);

        nuclides.push(result.nuclide);
        integrationIssues.push(...result.issues);

        standaloneIsomerCount++;
    }

    // Verify preservation of energy levels
    assert.deepEqual(
        mapped.energyLevels,
        originalLevels
    );
}

// Verify final dataset dimensions
assert.equal(groundStateCount, 43);
assert.equal(matchedIsomerCount, 14);
assert.equal(standaloneIsomerCount, 1);

assert.equal(nuclides.length, 58);
assert.equal(energyLevels.length, 3558);

// Verify unique nuclear state identities
const nuclideKeys = new Set(
    nuclides.map(
        nuclide =>
            `${nuclide.atomicNumber}:` +
            `${nuclide.massNumber}:` +
            `${nuclide.stateIndex}`
    )
);

assert.equal(
    nuclideKeys.size,
    nuclides.length
);

// Verify unique energy level identities
const levelKeys = new Set(
    energyLevels.map(
        level =>
            `${level.atomicNumber}:` +
            `${level.massNumber}:` +
            `${level.levelIndex}`
    )
);

assert.equal(
    levelKeys.size,
    energyLevels.length
);

// Verify nuclear state references
for (const nuclide of nuclides) {
    if (nuclide.levelIndex === undefined) {
        continue;
    }

    const level = energyLevels.find(
        level =>
            level.atomicNumber ===
                nuclide.atomicNumber &&
            level.massNumber ===
                nuclide.massNumber &&
            level.levelIndex ===
                nuclide.levelIndex
    );

    assert.ok(level);
    assert.equal(
        level.stateIndex,
        nuclide.stateIndex
    );
}

// Verify standalone Xe-133n
const standalone = nuclides.find(
    nuclide =>
        nuclide.massNumber === 133 &&
        nuclide.stateIndex === 2
);

assert.ok(standalone);
assert.equal(standalone.levelIndex, undefined);

assert.equal(
    standalone.sources[0].sourceId,
    "nubase-2026"
);

// Verify all isomer decay reports
for (const nuclide of nuclides) {
    if (nuclide.stateIndex === 0) {
        continue;
    }

    assert.ok(
        nuclide.decayReports?.some(
            report =>
                report.sourceId === "nubase-2026"
        )
    );
}

// Summarize the integration
console.log("\nXenon mapper integration summary:");

console.table({
    groundStates: groundStateCount,
    matchedIsomers: matchedIsomerCount,
    standaloneIsomers: standaloneIsomerCount,
    totalNuclides: nuclides.length,
    energyLevels: energyLevels.length,
    uniqueNuclides: nuclideKeys.size,
    uniqueEnergyLevels: levelKeys.size,
    integrationIssues: integrationIssues.length
});

if (integrationIssues.length > 0) {
    console.log("\nIntegration issues:");

    console.log(
        JSON.stringify(
            integrationIssues,
            null,
            4
        )
    );
}

console.log(
    "\nAll extended xenon mapper tests passed."
);