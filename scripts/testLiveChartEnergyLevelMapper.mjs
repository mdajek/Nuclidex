import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

import {
    parseLiveChartCsv
} from "../dist/importers/livechart/liveChartCsvParser.js";

import {
    mapLiveChartEnergyLevel,
    mapLiveChartEnergyLevels
} from "../dist/importers/livechart/liveChartEnergyLevelMapper.js";

// Real LiveChart data
const csv = await readFile(
    "data/raw/livechart/135xe_levels.csv",
    "utf8"
);

const rows = parseLiveChartCsv(csv);
const levels = mapLiveChartEnergyLevels(rows);

// Dataset size
assert.equal(levels.length, 38);

// All levels belong to Xe-135
assert.ok(levels.every(level =>
    level.atomicNumber === 54 &&
    level.massNumber === 135
));

// Ground state
const ground = levels.find(level => level.levelIndex === 0);

assert.ok(ground);
assert.equal(ground.excitationEnergyKeV.value, 0);
assert.equal(ground.spinParity, "3/2+");
assert.equal(ground.halfLifeSeconds.value, 32904);

// First excited level
const excited = levels.find(level => level.levelIndex === 1);

assert.ok(excited);
assert.equal(excited.excitationEnergyKeV.value, 288.455);
assert.equal(excited.excitationEnergyKeV.uncertainty.value, 0.015);
assert.equal(excited.spinParity, "1/2+");
assert.equal(excited.halfLifeSeconds, undefined);

// Isomeric level
const isomer = levels.find(level => level.levelIndex === 2);

assert.ok(isomer);
assert.equal(isomer.excitationEnergyKeV.value, 526.551);
assert.equal(isomer.excitationEnergyKeV.uncertainty.value, 0.013);
assert.equal(isomer.spinParity, "11/2-");
assert.equal(isomer.halfLifeSeconds.value, 917.4);
assert.equal(isomer.halfLifeSeconds.uncertainty.value, 3);

assert.equal(isomer.magneticDipoleMomentMuN.value, -1.1036);
assert.equal(isomer.magneticDipoleMomentMuN.uncertainty.value, 0.0014);

assert.equal(isomer.electricQuadrupoleMomentBarn.value, 0.61);
assert.equal(isomer.electricQuadrupoleMomentBarn.uncertainty.value, 0.02);

// Isomeric level decays
assert.equal(isomer.decays.length, 2);
assert.equal(isomer.decays[0].mode, "isomeric-transition");
assert.equal(isomer.decays[1].mode, "beta-minus");

// Spin-parity order
const level4 = levels.find(level => level.levelIndex === 4);
const level6 = levels.find(level => level.levelIndex === 6);

assert.ok(level4);
assert.ok(level6);

assert.equal(level4.spinParity, "5/2+");
assert.equal(level6.spinParity, "5/2+");

assert.equal(level4.spinParityOrder, 1);
assert.equal(level6.spinParityOrder, 2);

// State assignment is not performed yet
assert.ok(levels.every(level =>
    level.stateIndex === undefined
));

// Data provenance
assert.equal(isomer.sources[0].sourceId, "iaea-livechart");
assert.equal(isomer.sources[0].fieldGroup, "levels");
assert.equal(
    isomer.sources[0].ensdfPublicationCutoff,
    "22-Jan-2008"
);

// Relative energy - synthetic test
const shifted = mapLiveChartEnergyLevel({
    z: "54",
    n: "81",
    idx: "10",
    energy: "150",
    energy_shift: "X"
});

assert.equal(shifted.energyShift, "X");
assert.equal(shifted.relativeEnergyKeV.value, 150);
assert.equal(shifted.excitationEnergyKeV, undefined);

// Invalid level identification
assert.throws(() => mapLiveChartEnergyLevel({
    z: "54",
    n: "81",
    idx: "-1"
}));

assert.throws(() => mapLiveChartEnergyLevel({
    z: "54",
    n: "81",
    idx: "1.5"
}));

// Display mapped data
console.log("Mapped energy levels:", levels.length);

console.table(levels.map(level => ({
    index: level.levelIndex,
    energyKeV: level.excitationEnergyKeV?.value,
    spinParity: level.spinParity,
    halfLifeSeconds: level.halfLifeSeconds?.value
})));

console.log("\nXe-135m energy level:");
console.log(JSON.stringify(isomer, null, 4));

console.log("\nAll energy level mapper tests passed.");