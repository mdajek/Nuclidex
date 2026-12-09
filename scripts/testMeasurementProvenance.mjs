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
    parseNubaseStates
} from "../dist/importers/nubase/nubaseParser.js";

import {
    mapNubaseHalfLife,
    mapNubaseExcitationEnergy
} from "../dist/importers/nubase/nubaseMeasurementMapper.js";

import {
    mapNubaseDecays
} from "../dist/importers/nubase/nubaseDecayMapper.js";

// LiveChart ground state
const groundCsv = await readFile(
    "data/raw/livechart/135xe_ground_states.csv",
    "utf8"
);

const ground = mapLiveChartGroundState(
    parseLiveChartCsv(groundCsv)[0]
);

assert.equal(
    ground.atomicMassU.source.sourceId,
    "iaea-livechart"
);

assert.equal(
    ground.atomicMassU.source.recordId,
    "54:135:0"
);

assert.equal(
    ground.atomicMassU.source.field,
    "atomic_mass"
);

assert.equal(
    ground.qValues.betaMinusKeV.source.field,
    "qbm"
);

assert.equal(
    ground.halfLifeSeconds.source.fieldGroup,
    "ground_states"
);

// LiveChart energy levels
const levelsCsv = await readFile(
    "data/raw/livechart/135xe_levels.csv",
    "utf8"
);

const levels = mapLiveChartEnergyLevels(
    parseLiveChartCsv(levelsCsv)
);

const liveChartIsomer = levels.find(
    level => level.levelIndex === 2
);

assert.ok(liveChartIsomer);

assert.equal(
    liveChartIsomer.excitationEnergyKeV.source.recordId,
    "54:135:2"
);

assert.equal(
    liveChartIsomer.halfLifeSeconds.source.field,
    "half_life_sec"
);

assert.equal(
    liveChartIsomer.decays[0].branchingRatio.source.sourceId,
    "iaea-livechart"
);

// NUBASE isomer
const nubaseText = await readFile(
    "data/raw/nubase/nubase.mas26",
    "utf8"
);

const states = parseNubaseStates(nubaseText, 54);

const nubaseIsomer = states.find(
    state => state.designation === "135Xem"
);

assert.ok(nubaseIsomer);

const energy = mapNubaseExcitationEnergy(nubaseIsomer);
const halfLife = mapNubaseHalfLife(nubaseIsomer);

assert.equal(energy.status, "mapped");
assert.equal(halfLife.status, "mapped");

assert.equal(
    energy.measurement.source.sourceId,
    "nubase-2026"
);

assert.equal(
    energy.measurement.source.recordId,
    "135Xem"
);

assert.equal(
    halfLife.measurement.source.field,
    "halfLife"
);

const decays = mapNubaseDecays(nubaseIsomer);

assert.equal(
    decays[0].intensity.source.sourceId,
    "nubase-2026"
);

assert.equal(
    decays[0].intensity.source.field,
    "decayRaw[0]"
);

// Compare measurements from both sources
console.log("\nXe-135m half-life provenance:");

console.log(JSON.stringify({
    liveChart: liveChartIsomer.halfLifeSeconds,
    nubase: halfLife.measurement
}, null, 4));

console.log("\nAll measurement provenance tests passed.");