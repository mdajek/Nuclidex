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

// Load real LiveChart data
const groundCsv = await readFile(
    "data/raw/livechart/135xe_ground_states.csv",
    "utf8"
);

const levelsCsv = await readFile(
    "data/raw/livechart/135xe_levels.csv",
    "utf8"
);

const groundState = mapLiveChartGroundState(
    parseLiveChartCsv(groundCsv)[0]
);

const levels = mapLiveChartEnergyLevels(
    parseLiveChartCsv(levelsCsv)
);

// Confirmed Xe-135m assignment for this test
const confirmedIsomers = [
    {
        levelIndex: 2,
        stateIndex: 1
    }
];

const result = mapLiveChartIsomers(
    groundState,
    levels,
    confirmedIsomers
);

// Dataset size
assert.equal(result.nuclides.length, 2);
assert.equal(result.energyLevels.length, 38);

// Ground state
const ground = result.nuclides[0];

assert.equal(ground.atomicNumber, 54);
assert.equal(ground.massNumber, 135);
assert.equal(ground.stateIndex, 0);
assert.equal(ground.levelIndex, 0);
assert.equal(ground.halfLifeSeconds.value, 32904);

// Isomeric state
const isomer = result.nuclides[1];

assert.equal(isomer.atomicNumber, 54);
assert.equal(isomer.massNumber, 135);
assert.equal(isomer.stateIndex, 1);
assert.equal(isomer.levelIndex, 2);

assert.equal(isomer.excitationEnergyKeV.value, 526.551);
assert.equal(isomer.halfLifeSeconds.value, 917.4);
assert.equal(isomer.spinParity, "11/2-");

// Isomer decays
assert.equal(isomer.decays.length, 2);
assert.equal(isomer.decays[0].mode, "isomeric-transition");
assert.equal(isomer.decays[1].mode, "beta-minus");

// Ground state measurements must not be copied
assert.equal(isomer.atomicMassU, undefined);
assert.equal(isomer.qValues, undefined);
assert.equal(isomer.spinParityOrder, undefined);

// Energy level links
const linkedLevels = result.energyLevels.filter(
    level => level.stateIndex !== undefined
);

assert.equal(linkedLevels.length, 2);

assert.equal(
    linkedLevels.find(level => level.levelIndex === 0).stateIndex,
    0
);

assert.equal(
    linkedLevels.find(level => level.levelIndex === 2).stateIndex,
    1
);

// Original input must remain unchanged
assert.equal(groundState.levelIndex, undefined);

assert.ok(levels.every(
    level => level.stateIndex === undefined
));

// No confirmed isomers
const groundOnly = mapLiveChartIsomers(
    groundState,
    levels,
    []
);

assert.equal(groundOnly.nuclides.length, 1);
assert.equal(groundOnly.energyLevels.length, 38);

// Invalid level assignment
assert.throws(() => mapLiveChartIsomers(
    groundState,
    levels,
    [{ levelIndex: 999, stateIndex: 1 }]
));

// Duplicate state index
assert.throws(() => mapLiveChartIsomers(
    groundState,
    levels,
    [
        { levelIndex: 2, stateIndex: 1 },
        { levelIndex: 3, stateIndex: 1 }
    ]
));

// Display mapped states
console.table(result.nuclides.map(nuclide => ({
    Z: nuclide.atomicNumber,
    A: nuclide.massNumber,
    stateIndex: nuclide.stateIndex,
    levelIndex: nuclide.levelIndex,
    energyKeV: nuclide.excitationEnergyKeV?.value,
    halfLifeSeconds: nuclide.halfLifeSeconds?.value
})));

console.log("\nXe-135m nuclide:");
console.log(JSON.stringify(isomer, null, 4));

console.log("\nAll isomer mapper tests passed.");