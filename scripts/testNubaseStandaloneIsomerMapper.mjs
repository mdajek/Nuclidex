import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

import {
    parseNubaseStates
} from "../dist/importers/nubase/nubaseParser.js";

import {
    mapNubaseStandaloneIsomer
} from "../dist/importers/nubase/nubaseStandaloneIsomerMapper.js";

// Load real NUBASE data
const text = await readFile(
    "data/raw/nubase/nubase.mas26",
    "utf8"
);

const states = parseNubaseStates(text, 54);

// Find Xe-133n
const state = states.find(
    state => state.designation === "133Xen"
);

assert.ok(state);

const original = structuredClone(state);

// Map standalone isomer
const result = mapNubaseStandaloneIsomer(state);

const nuclide = result.nuclide;

// Nuclear identity
assert.equal(nuclide.atomicNumber, 54);
assert.equal(nuclide.massNumber, 133);
assert.equal(nuclide.stateIndex, 2);

// No artificial LiveChart level assignment
assert.equal(nuclide.levelIndex, undefined);

assert.equal(
    Object.hasOwn(nuclide, "levelIndex"),
    false
);

// Excitation energy
assert.equal(
    nuclide.excitationEnergyKeV.value,
    2107.3
);

assert.equal(
    nuclide.excitationEnergyKeV.uncertainty.value,
    1.0
);

// Half-life in seconds
assert.ok(
    Math.abs(
        nuclide.halfLifeSeconds.value - 0.00864
    ) < 1e-12
);

assert.ok(
    Math.abs(
        nuclide.halfLifeSeconds.uncertainty.value -
        0.00013
    ) < 1e-12
);

assert.equal(nuclide.stability, "radioactive");

// Preserve spin and parity
assert.equal(
    nuclide.spinParity,
    state.spinParityRaw.trim()
);

// Measurement provenance
assert.equal(
    nuclide.excitationEnergyKeV.source.sourceId,
    "nubase-2026"
);

assert.equal(
    nuclide.halfLifeSeconds.source.recordId,
    "133Xen"
);

// Record provenance
assert.equal(nuclide.sources.length, 1);

assert.equal(
    nuclide.sources[0].fieldGroup,
    "states"
);

assert.equal(
    nuclide.sources[0].recordId,
    "133Xen"
);

// Preserve decay reports
assert.equal(nuclide.decayReports.length, 1);

const report = nuclide.decayReports[0];

assert.equal(report.raw, state.decayRaw);

const transition = report.entries.find(
    entry => entry.mode === "isomeric-transition"
);

assert.ok(transition);
assert.equal(transition.intensity.value, 1);

// Do not automatically promote reported intensities
assert.equal(nuclide.decays, undefined);
assert.equal(nuclide.decayCoverage, "unknown");

// No unsupported measurements expected
assert.equal(result.issues.length, 0);

// Preserve the input
assert.deepEqual(state, original);

// Reject invalid isomer state
assert.throws(
    () => mapNubaseStandaloneIsomer({
        ...state,
        sourceStateCode: 0
    }),
    /Expected a NUBASE isomer/
);

// Preserve unsupported measurement information
const unsupported = mapNubaseStandaloneIsomer({
    ...state,
    halfLifeUncertaintyRaw: ">550ns"
});

assert.equal(unsupported.issues.length, 1);

assert.equal(
    unsupported.nuclide.halfLifeSeconds,
    undefined
);

assert.equal(
    unsupported.issues[0].original.uncertainty,
    ">550ns"
);

console.log("\nStandalone Xe-133n:");

console.log(
    JSON.stringify(result, null, 4)
);

console.log(
    "\nAll standalone isomer mapper tests passed."
);