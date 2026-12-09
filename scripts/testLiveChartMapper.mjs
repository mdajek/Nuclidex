import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

import {
    mapLiveChartDataset
} from "../dist/importers/livechart/liveChartMapper.js";

// Element identification
const xenon = {
    atomicNumber: 54,
    symbol: "Xe",
    name: "Xenon"
};

// Load raw LiveChart data
const groundStateCsv = await readFile(
    "data/raw/livechart/135xe_ground_states.csv",
    "utf8"
);

const levelsCsv = await readFile(
    "data/raw/livechart/135xe_levels.csv",
    "utf8"
);

// Prepare mapper input
const input = {
    massNumber: 135,
    groundStateCsv,
    levelsCsv,

    confirmedIsomers: [
        {
            levelIndex: 2,
            stateIndex: 1
        }
    ]
};

// Create nuclear dataset
const dataset = mapLiveChartDataset(
    xenon,
    [input]
);

// Dataset metadata
assert.equal(dataset.schemaVersion, 1);
assert.ok(dataset.generatedAt);

// Dataset size
assert.equal(dataset.elements.length, 1);
assert.equal(dataset.nuclides.length, 2);
assert.equal(dataset.energyLevels.length, 38);
assert.equal(dataset.sources.length, 1);

// Element
assert.equal(dataset.elements[0].atomicNumber, 54);
assert.equal(dataset.elements[0].symbol, "Xe");

// Ground state
const ground = dataset.nuclides.find(
    nuclide => nuclide.stateIndex === 0
);

assert.ok(ground);
assert.equal(ground.massNumber, 135);
assert.equal(ground.levelIndex, 0);
assert.equal(ground.halfLifeSeconds.value, 32904);
assert.equal(ground.qValues.betaMinusKeV.value, 1168.5917);

// Isomer
const isomer = dataset.nuclides.find(
    nuclide => nuclide.stateIndex === 1
);

assert.ok(isomer);
assert.equal(isomer.massNumber, 135);
assert.equal(isomer.levelIndex, 2);
assert.equal(isomer.excitationEnergyKeV.value, 526.551);
assert.equal(isomer.halfLifeSeconds.value, 917.4);

// Data source
assert.equal(
    dataset.sources[0].id,
    "iaea-livechart"
);

// Source references
const sourceIds = new Set(
    dataset.sources.map(source => source.id)
);

for (const record of [
    ...dataset.nuclides,
    ...dataset.energyLevels
]) {
    assert.ok(record.sources?.length > 0);

    for (const source of record.sources) {
        assert.ok(sourceIds.has(source.sourceId));
    }
}

// Duplicate input
assert.throws(() =>
    mapLiveChartDataset(xenon, [input, input])
);

// Incorrect mass number
assert.throws(() =>
    mapLiveChartDataset(xenon, [
        {
            ...input,
            massNumber: 133
        }
    ])
);

// Empty input
assert.throws(() =>
    mapLiveChartDataset(xenon, [])
);

// Display dataset summary
console.log("Nuclidex dataset summary:");

console.table({
    schemaVersion: dataset.schemaVersion,
    generatedAt: dataset.generatedAt,
    elements: dataset.elements.length,
    nuclides: dataset.nuclides.length,
    energyLevels: dataset.energyLevels.length,
    sources: dataset.sources.length
});

console.log("\nAll LiveChart integration tests passed.");