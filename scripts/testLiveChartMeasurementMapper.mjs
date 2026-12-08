import assert from "node:assert/strict";

import {
    mapMeasurement
} from "../dist/importers/livechart/liveChartMeasurementMapper.js";

// Floating-point comparison
function assertClose(actual, expected) {
    assert.ok(
        Math.abs(actual - expected) <=
        Math.max(1e-12, Math.abs(expected) * 1e-12)
    );
}

// Absolute uncertainty
const energy = mapMeasurement({
    value: "526.551",
    uncertainty: "0.013",
    unit: "keV",
    fieldName: "energy"
});

assert.equal(energy.value, 526.551);
assert.equal(energy.uncertainty.kind, "symmetric");
assert.equal(energy.uncertainty.value, 0.013);

// ENSDF uncertainty and unit conversion
const halfLife = mapMeasurement({
    value: "15.29",
    uncertainty: "5",
    uncertaintyNotation: "ensdf",
    unit: "m",
    scale: 60,
    fieldName: "half_life"
});

assertClose(halfLife.value, 917.4);
assertClose(halfLife.uncertainty.value, 3);

assert.equal(halfLife.original.value, "15.29");
assert.equal(halfLife.original.uncertainty, "5");
assert.equal(halfLife.original.unit, "m");

// Trailing zeros
const precision = mapMeasurement({
    value: "1.200",
    uncertainty: "5",
    uncertaintyNotation: "ensdf",
    fieldName: "test"
});

assertClose(precision.uncertainty.value, 0.005);

// Scientific notation
const scientific = mapMeasurement({
    value: "1.20e-6",
    uncertainty: "5",
    uncertaintyNotation: "ensdf",
    fieldName: "test"
});

assertClose(scientific.uncertainty.value, 5e-8);

// Asymmetric uncertainty
const asymmetric = mapMeasurement({
    value: "15.29",
    uncertainty: "+7-5",
    uncertaintyNotation: "ensdf",
    fieldName: "test"
});

assert.equal(asymmetric.uncertainty.kind, "asymmetric");
assertClose(asymmetric.uncertainty.plus, 0.07);
assertClose(asymmetric.uncertainty.minus, 0.05);

// Qualifier
const lowerLimit = mapMeasurement({
    value: "100",
    qualifier: "GT",
    unit: "s",
    fieldName: "half_life"
});

assert.equal(lowerLimit.qualifier, "greater-than");

// Missing measurement
assert.equal(
    mapMeasurement({
        value: "",
        fieldName: "radius"
    }),
    undefined
);

// Missing uncertainty
const missingUncertainty = mapMeasurement({
    value: "100",
    uncertainty: "",
    fieldName: "test"
});

assert.equal(missingUncertainty.uncertainty, undefined);

// Negative uncertainty
assert.throws(() => mapMeasurement({
    value: "10",
    uncertainty: "-2",
    fieldName: "test"
}));

// Unknown qualifier
assert.throws(() => mapMeasurement({
    value: "10",
    qualifier: "UNKNOWN",
    fieldName: "test"
}));

console.log("All measurement mapper tests passed.");