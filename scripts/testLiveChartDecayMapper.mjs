import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

import {
    parseLiveChartCsv
} from "../dist/importers/livechart/liveChartCsvParser.js";

import {
    mapDecayMode,
    calculateDaughterNuclide,
    mapLiveChartDecays
} from "../dist/importers/livechart/liveChartDecayMapper.js";

// Decay mode recognition
assert.equal(mapDecayMode("A"), "alpha");
assert.equal(mapDecayMode("B-"), "beta-minus");
assert.equal(mapDecayMode("EC"), "electron-capture");
assert.equal(mapDecayMode("IT"), "isomeric-transition");
assert.equal(mapDecayMode("SF"), "spontaneous-fission");
assert.equal(mapDecayMode("unknown-code"), "unknown");

// Uranium-238 alpha decay
assert.deepEqual(
    calculateDaughterNuclide("alpha", 92, 238),
    {
        atomicNumber: 90,
        massNumber: 234
    }
);

// Xenon-135 beta-minus decay
assert.deepEqual(
    calculateDaughterNuclide("beta-minus", 54, 135),
    {
        atomicNumber: 55,
        massNumber: 135
    }
);

// Xenon-136 double beta-minus decay
assert.deepEqual(
    calculateDaughterNuclide("double-beta-minus", 54, 136),
    {
        atomicNumber: 56,
        massNumber: 136
    }
);

// Xenon-124 double electron capture
assert.deepEqual(
    calculateDaughterNuclide("double-electron-capture", 54, 124),
    {
        atomicNumber: 52,
        massNumber: 124
    }
);

// Spontaneous fission
assert.equal(
    calculateDaughterNuclide("spontaneous-fission", 92, 238),
    undefined
);

// Invalid nuclide
assert.throws(() =>
    calculateDaughterNuclide("alpha", -1, 238)
);

// No decay data
assert.deepEqual(
    mapLiveChartDecays({}, 54, 132),
    []
);

// Unknown decay mode
const unknown = mapLiveChartDecays({
    decay_1: "unknown-code"
}, 54, 135);

assert.equal(unknown[0].mode, "unknown");
assert.equal(unknown[0].sourceMode, "unknown-code");
assert.equal(unknown[0].daughter, undefined);

// Branching ratio and uncertainty
const measured = mapLiveChartDecays({
    decay_1: "EC",
    "decay_1_%": "87.8",
    unc_1: "0.2"
}, 93, 236);

assert.ok(
    Math.abs(measured[0].branchingRatio.value - 0.878) < 1e-12
);

assert.ok(
    Math.abs(
        measured[0].branchingRatio.uncertainty.value - 0.002
    ) < 1e-12
);

// Invalid branching ratio
assert.throws(() => mapLiveChartDecays({
    decay_1: "B-",
    "decay_1_%": "150"
}, 54, 135));

// Real LiveChart data
const groundCsv = await readFile(
    "data/raw/livechart/135xe_ground_states.csv",
    "utf8"
);

const levelsCsv = await readFile(
    "data/raw/livechart/135xe_levels.csv",
    "utf8"
);

const groundRows = parseLiveChartCsv(groundCsv);
const levelRows = parseLiveChartCsv(levelsCsv);

const groundDecays = mapLiveChartDecays(
    groundRows[0],
    54,
    135
);

assert.equal(groundDecays.length, 1);
assert.equal(groundDecays[0].mode, "beta-minus");
assert.equal(groundDecays[0].branchingRatio.value, 1);

const isomer = levelRows.find(row => row.idx === "2");

assert.ok(isomer);

const isomerDecays = mapLiveChartDecays(
    isomer,
    54,
    135
);

assert.equal(isomerDecays.length, 2);
assert.equal(isomerDecays[0].mode, "isomeric-transition");
assert.equal(isomerDecays[1].mode, "beta-minus");

assert.ok(
    Math.abs(isomerDecays[0].branchingRatio.value - 0.994) < 1e-12
);

assert.ok(
    Math.abs(isomerDecays[1].branchingRatio.value - 0.006) < 1e-12
);

console.log("Xe-135 ground state decays:");
console.log(JSON.stringify(groundDecays, null, 4));

console.log("\nXe-135m decays:");
console.log(JSON.stringify(isomerDecays, null, 4));

// Extended decay mode mapping
assert.equal(
    mapDecayMode("ECP"),
    "electron-capture-delayed-proton"
);

assert.equal(
    mapDecayMode("B-2N"),
    "beta-delayed-two-neutrons"
);

assert.equal(
    mapDecayMode("2B+"),
    "double-beta-plus-family"
);

// Xe-110 -> Te-109
assert.deepEqual(
    calculateDaughterNuclide(
        "electron-capture-delayed-proton",
        54,
        110
    ),
    {
        atomicNumber: 52,
        massNumber: 109
    }
);

// Xe-113 -> Te-112
assert.deepEqual(
    calculateDaughterNuclide(
        "electron-capture-delayed-proton",
        54,
        113
    ),
    {
        atomicNumber: 52,
        massNumber: 112
    }
);

// Xe-149 -> Cs-147
assert.deepEqual(
    calculateDaughterNuclide(
        "beta-delayed-two-neutrons",
        54,
        149
    ),
    {
        atomicNumber: 55,
        massNumber: 147
    }
);

// Xe-150 -> Cs-148
assert.deepEqual(
    calculateDaughterNuclide(
        "beta-delayed-two-neutrons",
        54,
        150
    ),
    {
        atomicNumber: 55,
        massNumber: 148
    }
);

// Xe-124 -> Te-124
assert.deepEqual(
    calculateDaughterNuclide(
        "double-beta-plus-family",
        54,
        124
    ),
    {
        atomicNumber: 52,
        massNumber: 124
    }
);

// Combined electron capture and positron emission
assert.deepEqual(
    calculateDaughterNuclide(
        "electron-capture-beta-plus-combined",
        54,
        124
    ),
    {
        atomicNumber: 52,
        massNumber: 124
    }
);

// Preserve known branching ratio
const extendedEcp = mapLiveChartDecays({
    decay_1: "ECP",
    "decay_1_%": "7"
}, 54, 113);

assert.equal(extendedEcp[0].sourceMode, "ECP");

assert.ok(
    Math.abs(extendedEcp[0].branchingRatio.value - 0.07) < 1e-12
);

// Preserve missing branching ratio
const extendedB2n = mapLiveChartDecays({
    decay_1: "B-2N",
    "decay_1_%": ""
}, 54, 150);

assert.equal(extendedB2n[0].branchingRatio, undefined);

// All observed xenon decay codes
const xenonDecayCodes = [
    "2B-", "2B+", "2P", "A",
    "B-", "B-2N", "B-N", "B+P",
    "EC", "EC+B+", "ECP", "IT"
];

assert.ok(xenonDecayCodes.every(
    code => mapDecayMode(code) !== "unknown"
));

console.log("All extended decay mode tests passed.");

console.log("\nAll decay mapper tests passed.");