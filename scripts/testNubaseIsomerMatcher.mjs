import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

import {
    parseNubaseStates
} from "../dist/importers/nubase/nubaseParser.js";

import {
    matchNubaseIsomer
} from "../dist/importers/nubase/nubaseIsomerMatcher.js";

import {
    parseLiveChartCsv
} from "../dist/importers/livechart/liveChartCsvParser.js";

import {
    mapLiveChartEnergyLevels
} from "../dist/importers/livechart/liveChartEnergyLevelMapper.js";

// Load NUBASE data
const text = await readFile(
    "data/raw/nubase/nubase.mas26",
    "utf8"
);

const states = parseNubaseStates(text, 54);

// Validate current NUBASE snapshot
assert.equal(states.length, 15);

assert.ok(states.every(state =>
    state.atomicNumber === 54 &&
    state.classification === "isomer"
));

// Known test isomer
const xe135m = states.find(
    state =>
        state.massNumber === 135 &&
        state.stateSymbol === "m"
);

assert.ok(xe135m);

assert.equal(xe135m.sourceStateCode, 1);
assert.equal(xe135m.excitationEnergyRaw, "526.551");
assert.equal(xe135m.excitationUncertaintyRaw, "0.013");
assert.equal(xe135m.halfLifeRaw, "15.29");
assert.equal(xe135m.halfLifeUnit, "m");

// Synthetic energy level
const testLevel = {
    atomicNumber: 54,
    massNumber: 135,
    levelIndex: 2,
    excitationEnergyKeV: {
        value: 526.551
    }
};

// Exact match
const exact = matchNubaseIsomer(
    xe135m,
    [testLevel]
);

assert.equal(exact.status, "candidate");
assert.equal(exact.candidates.length, 1);
assert.equal(exact.candidates[0].energyDifferenceKeV, 0);

// Match within tolerance
const close = matchNubaseIsomer(
    xe135m,
    [{
        ...testLevel,
        excitationEnergyKeV: {
            value: 526.60
        }
    }]
);

assert.equal(close.status, "candidate");

// Ambiguous match
const ambiguous = matchNubaseIsomer(
    xe135m,
    [
        testLevel,
        {
            ...testLevel,
            levelIndex: 3,
            excitationEnergyKeV: {
                value: 526.56
            }
        }
    ]
);

assert.equal(ambiguous.status, "ambiguous");
assert.equal(ambiguous.candidates.length, 2);

// Wrong isotope
const wrongIsotope = matchNubaseIsomer(
    xe135m,
    [{
        ...testLevel,
        massNumber: 133
    }]
);

assert.equal(wrongIsotope.status, "unmatched");

// Unknown energy shift
const shifted = matchNubaseIsomer(
    xe135m,
    [{
        ...testLevel,
        energyShift: "X"
    }]
);

assert.equal(shifted.status, "unmatched");

// Estimated NUBASE energy
const estimated = matchNubaseIsomer(
    {
        ...xe135m,
        excitationEnergyRaw: "526#"
    },
    [testLevel]
);

assert.equal(estimated.status, "review");

// Test all xenon isomers against real LiveChart data
const levelCache = new Map();
const matches = [];

for (const state of states) {
    if (!levelCache.has(state.massNumber)) {
        const csv = await readFile(
            `data/raw/livechart/${state.massNumber}xe_levels.csv`,
            "utf8"
        );

        const levels = mapLiveChartEnergyLevels(
            parseLiveChartCsv(csv)
        );

        levelCache.set(state.massNumber, levels);
    }

    matches.push(
        matchNubaseIsomer(
            state,
            levelCache.get(state.massNumber)
        )
    );
}

const candidates = matches.filter(
    match => match.status === "candidate"
);

const unmatched = matches.filter(
    match => match.status === "unmatched"
);

// Regression tests for the current data snapshot
assert.equal(candidates.length, 14);
assert.equal(unmatched.length, 1);

assert.equal(
    unmatched[0].state.designation,
    "133Xen"
);

// Validate unique level assignments
const assignedLevels = candidates.map(match => {
    const level = match.candidates[0].level;

    return `${level.atomicNumber}:${level.massNumber}:${level.levelIndex}`;
});

assert.equal(
    new Set(assignedLevels).size,
    assignedLevels.length
);

// Validate known Xe-135m assignment
const xe135mMatch = candidates.find(
    match => match.state.designation === "135Xem"
);

assert.ok(xe135mMatch);
assert.equal(
    xe135mMatch.candidates[0].level.levelIndex,
    2
);

console.log("NUBASE isomer matching summary:");

console.table({
    states: states.length,
    candidates: candidates.length,
    unmatched: unmatched.length
});

console.log(
    "\nAll NUBASE isomer matcher tests passed."
);