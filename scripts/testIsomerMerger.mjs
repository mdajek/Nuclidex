import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

import {
    parseLiveChartCsv
} from "../dist/importers/livechart/liveChartCsvParser.js";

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
    mergeMatchedIsomer
} from "../dist/importers/isomerMerger.js";

// Load real LiveChart data
const groundCsv = await readFile(
    "data/raw/livechart/135xe_ground_states.csv",
    "utf8"
);

const levelsCsv = await readFile(
    "data/raw/livechart/135xe_levels.csv",
    "utf8"
);

// Parse and map the ground state
const groundState = mapLiveChartGroundState(
    parseLiveChartCsv(groundCsv)[0]
);

// Parse and map energy levels
const energyLevels = mapLiveChartEnergyLevels(
    parseLiveChartCsv(levelsCsv)
);

// Use the confirmed Xe-135m assignment
const mapped = mapLiveChartIsomers(
    groundState,
    energyLevels,
    [
        {
            levelIndex: 2,
            stateIndex: 1
        }
    ]
);

const liveChartIsomer = mapped.nuclides.find(
    nuclide => nuclide.stateIndex === 1
);

assert.ok(liveChartIsomer);

// Load real NUBASE data
const nubaseText = await readFile(
    "data/raw/nubase/nubase.mas26",
    "utf8"
);

const nubaseStates = parseNubaseStates(
    nubaseText,
    54
);

const nubaseIsomer = nubaseStates.find(
    state => state.designation === "135Xem"
);

assert.ok(nubaseIsomer);

// Preserve input data
const originalIsomer = structuredClone(
    liveChartIsomer
);

const originalLevels = structuredClone(
    mapped.energyLevels
);

// Integrate both sources
const result = mergeMatchedIsomer(
    liveChartIsomer,
    nubaseIsomer
);

const merged = result.nuclide;

// Nuclear identity
assert.equal(merged.atomicNumber, 54);
assert.equal(merged.massNumber, 135);
assert.equal(merged.stateIndex, 1);
assert.equal(merged.levelIndex, 2);

// Excitation energy
assert.equal(
    merged.excitationEnergyKeV.source.sourceId,
    "iaea-livechart"
);

// Alternative excitation energy
assert.equal(
    merged.measurementComparisons
        .excitationEnergyKeV
        .alternatives[0]
        .source.sourceId,
    "nubase-2026"
);

// Half-life
assert.equal(
    merged.halfLifeSeconds.source.sourceId,
    "nubase-2026"
);

// Alternative half-life
assert.equal(
    merged.measurementComparisons
        .halfLifeSeconds
        .alternatives[0]
        .source.sourceId,
    "iaea-livechart"
);

// Preserve LiveChart decay data
assert.deepEqual(
    merged.decays,
    originalIsomer.decays
);

// Verify NUBASE decay report
const report = merged.decayReports.find(
    report => report.sourceId === "nubase-2026"
);

assert.ok(report);

assert.equal(report.recordId, "135Xem");

assert.equal(
    report.raw,
    nubaseIsomer.decayRaw
);

assert.ok(
    report.entries.some(
        entry => entry.mode === "isomeric-transition"
    )
);

assert.ok(
    report.entries.some(
        entry => entry.mode === "beta-minus"
    )
);

// Verify that the inputs were not modified
assert.deepEqual(
    liveChartIsomer,
    originalIsomer
);

assert.deepEqual(
    mapped.energyLevels,
    originalLevels
);

// No unsupported measurements expected
assert.equal(result.issues.length, 0);

// Reject mismatched isomers
assert.throws(
    () => mergeMatchedIsomer(
        liveChartIsomer,
        {
            ...nubaseIsomer,
            massNumber: 133
        }
    ),
    /identity does not match/
);

console.log("\nFully integrated Xe-135m:");

console.log(
    JSON.stringify(result, null, 4)
);

console.log(
    "\nAll isomer integration tests passed."
);