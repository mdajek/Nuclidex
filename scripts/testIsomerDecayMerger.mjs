import assert from "node:assert/strict";

import {
    mergeMatchedIsomerDecays
} from "../dist/importers/isomerDecayMerger.js";

// Example LiveChart isomer
const liveChart = {
    atomicNumber: 54,
    massNumber: 135,
    stateIndex: 1,
    levelIndex: 2,

    stability: "radioactive",
    spinParity: "11/2-",

    decays: [
        {
            mode: "isomeric-transition",
            sourceMode: "IT",
            branchingRatio: {
                value: 0.994
            }
        },
        {
            mode: "beta-minus",
            sourceMode: "B-",
            branchingRatio: {
                value: 0.006
            }
        }
    ],

    decayCoverage: "partial"
};

// Example NUBASE isomer
const nubase = {
    atomicNumber: 54,
    massNumber: 135,
    sourceStateCode: 1,
    designation: "135Xem",
    stateSymbol: "m",
    classification: "isomer",

    excitationEnergyRaw: "526.551",
    excitationUncertaintyRaw: "0.013",
    excitationOrigin: "",
    orderingFlags: "",

    halfLifeRaw: "15.29",
    halfLifeUnit: "m",
    halfLifeUncertaintyRaw: "0.05",

    spinParityRaw: "11/2-*",

    decayRaw: "IT=99.70 17;B-=0.30 17",

    rawLine: ""
};

// Preserve the original input
const original = structuredClone(liveChart);

// Merge decay data
const merged = mergeMatchedIsomerDecays(
    liveChart,
    nubase
);

// Preserve nuclear identity
assert.equal(merged.atomicNumber, 54);
assert.equal(merged.massNumber, 135);
assert.equal(merged.stateIndex, 1);
assert.equal(merged.levelIndex, 2);

// Preserve the main LiveChart decay set
assert.deepEqual(
    merged.decays,
    original.decays
);

assert.equal(
    merged.decayCoverage,
    "partial"
);

// Verify the NUBASE report
assert.equal(merged.decayReports.length, 1);

const report = merged.decayReports[0];

assert.equal(report.sourceId, "nubase-2026");
assert.equal(report.recordId, "135Xem");
assert.equal(report.version, "2026");

assert.equal(
    report.raw,
    nubase.decayRaw
);

assert.equal(report.entries.length, 2);

// Verify decay modes
assert.equal(
    report.entries[0].mode,
    "isomeric-transition"
);

assert.equal(
    report.entries[1].mode,
    "beta-minus"
);

// Verify decay intensities
assert.ok(
    Math.abs(
        report.entries[0].intensity.value - 0.997
    ) < 1e-12
);

assert.ok(
    Math.abs(
        report.entries[1].intensity.value - 0.003
    ) < 1e-12
);

// Verify measurement provenance
assert.equal(
    report.entries[0].intensity.source.sourceId,
    "nubase-2026"
);

assert.equal(
    report.entries[0].intensity.source.recordId,
    "135Xem"
);

// Ensure the original object was not modified
assert.notEqual(merged, liveChart);

assert.deepEqual(liveChart, original);

// Repeated integration must not create duplicates
const repeated = mergeMatchedIsomerDecays(
    merged,
    nubase
);

assert.equal(repeated.decayReports.length, 1);

assert.deepEqual(repeated, merged);

// Preserve reports from other sources
const otherReport = {
    sourceId: "example-source",
    recordId: "135Xem",
    raw: "",
    entries: []
};

const multiple = mergeMatchedIsomerDecays(
    {
        ...merged,
        decayReports: [
            otherReport,
            ...merged.decayReports
        ]
    },
    nubase
);

assert.equal(multiple.decayReports.length, 2);

assert.deepEqual(
    multiple.decayReports[0],
    otherReport
);

// Preserve unknown intensities and possible decays
const uncertain = mergeMatchedIsomerDecays(
    liveChart,
    {
        ...nubase,
        decayRaw: "IT=?;B-?"
    }
);

assert.equal(
    uncertain.decayReports[0].entries[0].status,
    "unknown-intensity"
);

assert.equal(
    uncertain.decayReports[0].entries[1].status,
    "possible"
);

// Reject mismatched nuclear states
assert.throws(
    () => mergeMatchedIsomerDecays(
        liveChart,
        {
            ...nubase,
            massNumber: 133
        }
    ),
    /identity does not match/
);

// Reject isomers without a matched level
assert.throws(
    () => mergeMatchedIsomerDecays(
        {
            ...liveChart,
            levelIndex: undefined
        },
        nubase
    ),
    /Expected a matched nuclear isomer/
);

console.log("\nMerged Xe-135m decay data:");

console.log(
    JSON.stringify(merged, null, 4)
);

console.log(
    "\nAll isomer decay merger tests passed."
);