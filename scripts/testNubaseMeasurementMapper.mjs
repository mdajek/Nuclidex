import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

import {
    parseNubaseStates
} from "../dist/importers/nubase/nubaseParser.js";

import {
    mapNubaseMeasurement,
    mapNubaseExcitationEnergy,
    mapNubaseHalfLife
} from "../dist/importers/nubase/nubaseMeasurementMapper.js";

// Compare floating-point numbers
function assertClose(actual, expected) {
    const tolerance = Math.abs(expected) * 1e-12;

    assert.ok(
        Math.abs(actual - expected) <= tolerance,
        `Expected ${expected}, received ${actual}`
    );
}

// Half-life conversion
const halfLife = mapNubaseMeasurement(
    "15.29", "0.05", "m", "half-life"
);

assert.equal(halfLife.status, "mapped");
assertClose(halfLife.measurement.value, 917.4);
assertClose(halfLife.measurement.uncertainty.value, 3);

// Equivalent units
const nano = mapNubaseMeasurement(
    "140", "", "ns", "half-life"
);

const micro = mapNubaseMeasurement(
    "0.14", "", "us", "half-life"
);

assertClose(
    nano.measurement.value,
    micro.measurement.value
);

// Estimated value
const estimated = mapNubaseMeasurement(
    "50#", "", "ms", "half-life"
);

assert.equal(estimated.status, "mapped");
assert.equal(estimated.measurement.estimated, true);
assertClose(estimated.measurement.value, 0.05);

// Lower limit
const lowerLimit = mapNubaseMeasurement(
    ">550", "", "ns", "half-life"
);

assert.equal(lowerLimit.status, "mapped");

assert.equal(
    lowerLimit.measurement.qualifier,
    "greater-than"
);

assertClose(
    lowerLimit.measurement.value,
    550e-9
);

// Estimated value with a separate lower limit
const complex = mapNubaseMeasurement(
    "50#", ">550ns", "ms", "half-life"
);

assert.equal(complex.status, "review");
assert.equal(complex.original.uncertainty, ">550ns");

// Missing value
assert.equal(
    mapNubaseMeasurement(
        "", "", "", "half-life"
    ).status,
    "missing"
);

// Stable source designation
assert.equal(
    mapNubaseMeasurement(
        "stbl", "", "", "half-life"
    ).status,
    "stable"
);

// Unknown unit
assert.equal(
    mapNubaseMeasurement(
        "15", "", "xyz", "half-life"
    ).status,
    "review"
);

// Invalid half-life
assert.equal(
    mapNubaseMeasurement(
        "0", "", "s", "half-life"
    ).status,
    "review"
);

// Test real NUBASE xenon data
const text = await readFile(
    "data/raw/nubase/nubase.mas26",
    "utf8"
);

const states = parseNubaseStates(text, 54);

assert.equal(states.length, 15);

const results = states.map(state => {
    const energy = mapNubaseExcitationEnergy(state);
    const halfLife = mapNubaseHalfLife(state);

    assert.equal(
        energy.status,
        "mapped",
        `${state.designation}: energy mapping failed`
    );

    assert.equal(
        halfLife.status,
        "mapped",
        `${state.designation}: half-life mapping failed`
    );

    return {
        isomer: state.designation,
        energyKeV: energy.measurement.value,
        energyUncertaintyKeV:
            energy.measurement.uncertainty?.value,
        halfLifeSeconds: halfLife.measurement.value,
        halfLifeUncertaintySeconds:
            halfLife.measurement.uncertainty?.value
    };
});

console.log("\nMapped NUBASE measurements:");

console.table(results);

console.log(
    "\nAll NUBASE measurement mapper tests passed."
);