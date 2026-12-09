import assert from "node:assert/strict";

import {
    resolveMeasurements
} from "../dist/importers/measurementResolver.js";

// Missing measurements
const missing = resolveMeasurements(
    undefined,
    undefined
);

assert.equal(missing.status, "missing");
assert.equal(missing.primary, undefined);
assert.equal(missing.alternatives.length, 0);

// Example measurements
const liveChartEnergy = {
    value: 404.8,
    source: {
        sourceId: "iaea-livechart",
        recordId: "54:113:3",
        field: "energy"
    }
};

const nubaseEnergy = {
    value: 403.6,
    uncertainty: {
        kind: "symmetric",
        value: 1.4
    },
    source: {
        sourceId: "nubase-2026",
        recordId: "113Xem",
        field: "excitationEnergy"
    }
};

// Only one available measurement
const single = resolveMeasurements(
    undefined,
    nubaseEnergy
);

assert.equal(single.status, "single-source");
assert.equal(single.primary.value, 403.6);

// Different values
const different = resolveMeasurements(
    liveChartEnergy,
    nubaseEnergy
);

assert.equal(different.status, "different-value");
assert.equal(different.primary.value, 404.8);
assert.equal(different.alternatives[0].value, 403.6);
assert.equal(different.requiresReview, true);

// Preserve both sources
assert.equal(
    different.primary.source.sourceId,
    "iaea-livechart"
);

assert.equal(
    different.alternatives[0].source.sourceId,
    "nubase-2026"
);

// Reverse source priority
const reversed = resolveMeasurements(
    nubaseEnergy,
    liveChartEnergy
);

assert.equal(reversed.primary.value, 403.6);

// Identical values
const equal = resolveMeasurements(
    { value: 917.4 },
    { value: 917.4 }
);

assert.equal(equal.status, "same-value");
assert.equal(equal.alternatives.length, 1);
assert.equal(equal.requiresReview, false);

// Floating-point precision
const floatingPoint = resolveMeasurements(
    { value: 0.1 + 0.2 },
    { value: 0.3 }
);

assert.equal(floatingPoint.status, "same-value");

// Valid zero value
const zero = resolveMeasurements(
    { value: 0 },
    undefined
);

assert.equal(zero.primary.value, 0);

// Different measurement meaning
const limit = resolveMeasurements(
    {
        value: 50,
        qualifier: "greater-than"
    },
    {
        value: 50
    }
);

assert.equal(limit.status, "different-meaning");
assert.equal(limit.primary.qualifier, undefined);
assert.equal(limit.requiresReview, true);

assert.equal(
    limit.selectionReason,
    "unqualified-value"
);

assert.equal(
    limit.alternatives[0].qualifier,
    "greater-than"
);

// Estimated value
const estimated = resolveMeasurements(
    {
        value: 50,
        estimated: true
    },
    {
        value: 48
    }
);

assert.equal(estimated.primary.value, 48);

assert.equal(
    estimated.alternatives[0].estimated,
    true
);

assert.equal(
    estimated.status,
    "different-meaning"
);

// Verify that source measurements are preserved
assert.equal(liveChartEnergy.value, 404.8);
assert.equal(nubaseEnergy.value, 403.6);

console.log("\nXe-113m energy resolution:");

console.log(
    JSON.stringify(different, null, 4)
);

console.log(
    "\nAll measurement resolver tests passed."
);