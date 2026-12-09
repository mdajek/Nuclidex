import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

import {
    parseNubaseStates
} from "../dist/importers/nubase/nubaseParser.js";

import {
    mapNubaseDecayEntry,
    mapNubaseDecays
} from "../dist/importers/nubase/nubaseDecayMapper.js";

function assertClose(actual, expected) {
    assert.ok(
        Math.abs(actual - expected) < 1e-12,
        `Expected ${expected}, received ${actual}`
    );
}

// Isomeric transition
const it = mapNubaseDecayEntry("IT=100");

assert.equal(it.status, "reported");
assert.equal(it.mode, "isomeric-transition");
assertClose(it.intensity.value, 1);

// ENSDF uncertainty
const itWithUncertainty =
    mapNubaseDecayEntry("IT=99.70 17");

assertClose(
    itWithUncertainty.intensity.value,
    0.997
);

assertClose(
    itWithUncertainty.intensity.uncertainty.value,
    0.0017
);

// Beta-minus decay
const beta = mapNubaseDecayEntry("B-=0.30 17");

assert.equal(beta.mode, "beta-minus");
assertClose(beta.intensity.value, 0.003);
assertClose(beta.intensity.uncertainty.value, 0.0017);

// Electron capture and positron emission family
assert.equal(
    mapNubaseDecayEntry("B+=100").mode,
    "electron-capture-beta-plus"
);

// Delayed neutron emission
assert.equal(
    mapNubaseDecayEntry("B-n=20").mode,
    "beta-delayed-neutron"
);

// Upper limit
const limit = mapNubaseDecayEntry("B-n<1");

assert.equal(
    limit.intensity.qualifier,
    "less-than"
);

assertClose(limit.intensity.value, 0.01);

// Approximate intensity
const approximate =
    mapNubaseDecayEntry("B+~100");

assert.equal(
    approximate.intensity.qualifier,
    "approximate"
);

// Estimated intensity
const estimated =
    mapNubaseDecayEntry("A=0.0020#");

assert.equal(estimated.intensity.estimated, true);

// Possible decay
const possible = mapNubaseDecayEntry("B-2n ?");

assert.equal(possible.status, "possible");
assert.equal(possible.intensity, undefined);

// Unknown intensity
assert.equal(
    mapNubaseDecayEntry("A=?").status,
    "unknown-intensity"
);

// Invalid intensity
assert.equal(
    mapNubaseDecayEntry("IT=120").status,
    "review"
);

// Isotopic abundance is not a decay
const abundance =
    mapNubaseDecayEntry("IS=8.857 72");

assert.equal(abundance.kind, "abundance");
assert.equal(abundance.mode, undefined);

assertClose(
    abundance.intensity.value,
    0.08857
);

// Unsupported notation
assert.equal(
    mapNubaseDecayEntry("IT=100[gs=0,m=100]").status,
    "review"
);

// Load real NUBASE data
const text = await readFile(
    "data/raw/nubase/nubase.mas26",
    "utf8"
);

const states = parseNubaseStates(text, 54);

assert.equal(states.length, 15);

const xe135m = states.find(
    state => state.designation === "135Xem"
);

assert.ok(xe135m);

const xe135mDecays = mapNubaseDecays(xe135m);

assert.equal(xe135mDecays.length, 2);

assertClose(
    xe135mDecays[0].intensity.value,
    0.997
);

assertClose(
    xe135mDecays[1].intensity.value,
    0.003
);

// Standalone isomer
const xe133m2 = states.find(
    state => state.designation === "133Xen"
);

assert.ok(xe133m2);

const xe133m2Decays = mapNubaseDecays(xe133m2);

assert.equal(xe133m2Decays.length, 1);

assert.equal(
    xe133m2Decays[0].mode,
    "isomeric-transition"
);

assertClose(
    xe133m2Decays[0].intensity.value,
    1
);

// Analyze all xenon isomer decay entries
const results = states.flatMap(state =>
    mapNubaseDecays(state).map(entry => ({
        isomer: state.designation,
        source: entry.raw,
        mode: entry.mode,
        status: entry.status,
        intensity: entry.intensity?.value,
        uncertainty: entry.intensity?.uncertainty?.value,
        reason: entry.reason
    }))
);

console.log("\nNUBASE xenon isomer decays:");

console.table(results);

console.log("\nDecay mapping summary:");

console.table({
    isomers: states.length,
    entries: results.length,
    reported: results.filter(
        entry => entry.status === "reported"
    ).length,
    possible: results.filter(
        entry => entry.status === "possible"
    ).length,
    unknownIntensity: results.filter(
        entry => entry.status === "unknown-intensity"
    ).length,
    review: results.filter(
        entry => entry.status === "review"
    ).length
});

console.log(
    "\nAll NUBASE decay mapper tests passed."
);