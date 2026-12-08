import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

import {
    parseLiveChartCsv
} from "../dist/importers/livechart/liveChartCsvParser.js";

import {
    mapLiveChartQValues
} from "../dist/importers/livechart/liveChartQValuesMapper.js";

// Positive Q-value
const positive = mapLiveChartQValues({
    qbm: "1168.5917",
    unc_qb: "3.6623"
});

assert.equal(
    positive.betaMinusKeV.value,
    1168.5917
);

assert.equal(
    positive.betaMinusKeV.uncertainty.value,
    3.6623
);

// Negative Q-value
const negative = mapLiveChartQValues({
    qa: "-3627.2591",
    unc_qa: "3.6690"
});

assert.equal(
    negative.alphaKeV.value,
    -3627.2591
);

// Zero Q-value
const zero = mapLiveChartQValues({
    qec: "0"
});

assert.equal(zero.electronCaptureKeV.value, 0);

// Missing Q-values
assert.equal(mapLiveChartQValues({}), undefined);

assert.equal(
    mapLiveChartQValues({
        qbm: "",
        qa: "",
        qec: ""
    }),
    undefined
);

// Invalid numeric value
assert.throws(() => mapLiveChartQValues({
    qbm: "invalid"
}));

// Negative uncertainty
assert.throws(() => mapLiveChartQValues({
    qbm: "100",
    unc_qb: "-5"
}));

// Uncertainty without Q-value
assert.throws(() => mapLiveChartQValues({
    qbm: "",
    unc_qb: "5"
}));

// Real LiveChart data
const csv = await readFile(
    "data/raw/livechart/135xe_ground_states.csv",
    "utf8"
);

const rows = parseLiveChartCsv(csv);
const qValues = mapLiveChartQValues(rows[0]);

assert.ok(qValues);

assert.equal(
    qValues.betaMinusKeV.value,
    1168.5917
);

assert.equal(
    qValues.betaDelayedNeutronKeV.value,
    -7593.5175
);

assert.equal(
    qValues.alphaKeV.value,
    -3627.2591
);

assert.equal(
    qValues.electronCaptureKeV.value,
    -2634.185
);

assert.equal(
    qValues.alphaKeV.original.uncertainty,
    "3.6690"
);

assert.equal(Object.keys(qValues).length, 4);

console.log("Xe-135 Q-values:");
console.log(JSON.stringify(qValues, null, 4));

console.log("\nAll Q-values mapper tests passed.");