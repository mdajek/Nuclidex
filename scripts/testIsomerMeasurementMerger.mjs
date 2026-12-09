import assert from "node:assert/strict";

import {
    mergeMatchedIsomerMeasurements
} from "../dist/importers/isomerMeasurementMerger.js";

// Example LiveChart isomer
const liveChart = {
    atomicNumber: 54,
    massNumber: 131,
    stateIndex: 1,
    levelIndex: 2,

    stability: "radioactive",

    spinParity: "11/2-",

    excitationEnergyKeV: {
        value: 163.93,
        source: {
            sourceId: "iaea-livechart",
            recordId: "54:131:2",
            field: "energy"
        }
    },

    halfLifeSeconds: {
        value: 11.84 * 86400,
        source: {
            sourceId: "iaea-livechart",
            recordId: "54:131:2",
            field: "half_life_sec"
        }
    },

    halfLifeOriginal: {
        value: "11.84",
        unit: "d"
    }
};

// Example NUBASE isomer
const nubase = {
    atomicNumber: 54,
    massNumber: 131,
    sourceStateCode: 1,
    designation: "131Xem",
    stateSymbol: "m",
    classification: "isomer",

    excitationEnergyRaw: "163.930",
    excitationUncertaintyRaw: "0.008",
    excitationOrigin: "",
    orderingFlags: "",

    halfLifeRaw: "11.955",
    halfLifeUnit: "d",
    halfLifeUncertaintyRaw: "0.012",

    spinParityRaw: "11/2-*",
    decayRaw: "",
    rawLine: ""
};

const result = mergeMatchedIsomerMeasurements(
    liveChart,
    nubase
);

const merged = result.nuclide;

// Preserve nuclear identity
assert.equal(merged.atomicNumber, 54);
assert.equal(merged.massNumber, 131);
assert.equal(merged.stateIndex, 1);
assert.equal(merged.levelIndex, 2);

// Preserve other LiveChart properties
assert.equal(merged.spinParity, "11/2-");

// Prefer LiveChart excitation energy
assert.equal(
    merged.excitationEnergyKeV.source.sourceId,
    "iaea-livechart"
);

// Preserve alternative energy measurement
assert.equal(
    merged.measurementComparisons
        .excitationEnergyKeV.status,
    "same-value"
);

assert.equal(
    merged.measurementComparisons
        .excitationEnergyKeV.alternatives.length,
    1
);

// Prefer NUBASE half-life
assert.equal(
    merged.halfLifeSeconds.source.sourceId,
    "nubase-2026"
);

assert.equal(
    merged.halfLifeSeconds.value,
    11.955 * 86400
);

// Preserve alternative half-life
assert.equal(
    merged.measurementComparisons
        .halfLifeSeconds.status,
    "different-value"
);

assert.equal(
    merged.measurementComparisons
        .halfLifeSeconds.alternatives[0].value,
    11.84 * 86400
);

// Update original half-life notation
assert.equal(
    merged.halfLifeOriginal.value,
    "11.955"
);

// Verify that the input was not modified
assert.notEqual(merged, liveChart);

assert.equal(
    liveChart.halfLifeSeconds.value,
    11.84 * 86400
);

assert.equal(
    liveChart.halfLifeOriginal.value,
    "11.84"
);

// No unsupported measurements
assert.equal(result.issues.length, 0);

// Missing LiveChart half-life
const missingHalfLife = { ...liveChart };

delete missingHalfLife.halfLifeSeconds;
delete missingHalfLife.halfLifeOriginal;

const filled = mergeMatchedIsomerMeasurements(
    missingHalfLife,
    nubase
);

assert.equal(
    filled.nuclide.halfLifeSeconds.value,
    11.955 * 86400
);

assert.equal(
    filled.nuclide.measurementComparisons
        .halfLifeSeconds.status,
    "single-source"
);

// Unsupported NUBASE uncertainty
const unsupported = mergeMatchedIsomerMeasurements(
    liveChart,
    {
        ...nubase,
        halfLifeUncertaintyRaw: ">550ns"
    }
);

assert.equal(unsupported.issues.length, 1);

assert.equal(
    unsupported.issues[0].original.uncertainty,
    ">550ns"
);

assert.equal(
    unsupported.nuclide.halfLifeSeconds.value,
    11.84 * 86400
);

// Reject mismatched isotopes
assert.throws(
    () => mergeMatchedIsomerMeasurements(
        liveChart,
        {
            ...nubase,
            massNumber: 133
        }
    ),
    /identity does not match/
);

// Reject shifted energies
assert.throws(
    () => mergeMatchedIsomerMeasurements(
        {
            ...liveChart,
            energyShift: "X"
        },
        nubase
    ),
    /shifted excitation energies/
);

console.log("\nMerged Xe-131m:");

console.log(
    JSON.stringify(result, null, 4)
);

console.log(
    "\nAll isomer measurement merger tests passed."
);