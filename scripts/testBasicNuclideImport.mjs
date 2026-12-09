import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

import {
    parseLiveChartCsv
} from "../dist/importers/livechart/liveChartCsvParser.js";

import {
    mapLiveChartBasicNuclides
} from "../dist/importers/livechart/liveChartBasicNuclideMapper.js";

// Test symbol normalization and sorting
const sample = mapLiveChartBasicNuclides([
    { z: "54", n: "81", symbol: "XE" },
    { z: "1", n: "0", symbol: "h" },
    { z: "0", n: "1", symbol: "n" },
    { z: "54", n: "78", symbol: "xe" }
]);

assert.deepEqual(sample, [
    {
        atomicNumber: 1,
        neutronNumber: 0,
        massNumber: 1,
        symbol: "H"
    },
    {
        atomicNumber: 54,
        neutronNumber: 78,
        massNumber: 132,
        symbol: "Xe"
    },
    {
        atomicNumber: 54,
        neutronNumber: 81,
        massNumber: 135,
        symbol: "Xe"
    }
]);

// Reject duplicate nuclides
assert.throws(
    () => mapLiveChartBasicNuclides([
        { z: "54", n: "81", symbol: "Xe" },
        { z: "54", n: "81", symbol: "Xe" }
    ]),
    /Duplicate nuclide/
);

// Reject negative neutron numbers
assert.throws(
    () => mapLiveChartBasicNuclides([
        { z: "54", n: "-1", symbol: "Xe" }
    ])
);

// Reject fractional proton numbers
assert.throws(
    () => mapLiveChartBasicNuclides([
        { z: "54.5", n: "81", symbol: "Xe" }
    ])
);

// Reject invalid symbols
assert.throws(
    () => mapLiveChartBasicNuclides([
        { z: "54", n: "81", symbol: "123" }
    ]),
    /Invalid element symbol/
);

// Reject empty input
assert.throws(
    () => mapLiveChartBasicNuclides([]),
    /No basic nuclides/
);

// Load generated nuclide index
const index = JSON.parse(
    await readFile(
        "data/nuclide-index.json",
        "utf8"
    )
);

// Validate index structure
assert.equal(index.schemaVersion, 1);

assert.ok(
    Number.isFinite(
        Date.parse(index.generatedAt)
    )
);

assert.ok(Array.isArray(index.nuclides));
assert.ok(index.nuclides.length > 0);

assert.ok(
    index.sources.some(
        source => source.id === "iaea-livechart"
    )
);

// Compare the index with source data
const csv = await readFile(
    "data/raw/livechart/all_ground_states.csv",
    "utf8"
);

const rows = parseLiveChartCsv(csv);

const expected = mapLiveChartBasicNuclides(rows);

assert.deepEqual(
    index.nuclides,
    expected
);

// Validate every basic nuclide
const identifiers = new Set();

for (const nuclide of index.nuclides) {

    assert.ok(
        Number.isSafeInteger(nuclide.atomicNumber)
    );

    assert.ok(nuclide.atomicNumber > 0);

    assert.ok(
        Number.isSafeInteger(nuclide.neutronNumber)
    );

    assert.ok(nuclide.neutronNumber >= 0);

    assert.equal(
        nuclide.massNumber,
        nuclide.atomicNumber +
        nuclide.neutronNumber
    );

    assert.match(
        nuclide.symbol,
        /^[A-Z][a-z]{0,2}$/
    );

    const identifier =
        `${nuclide.atomicNumber}:` +
        `${nuclide.neutronNumber}`;

    assert.ok(
        !identifiers.has(identifier),
        `Duplicate nuclide: ${identifier}`
    );

    identifiers.add(identifier);
}

// Verify known nuclides
assert.ok(
    index.nuclides.some(
        nuclide =>
            nuclide.atomicNumber === 1 &&
            nuclide.neutronNumber === 0 &&
            nuclide.symbol === "H"
    )
);

assert.ok(
    index.nuclides.some(
        nuclide =>
            nuclide.atomicNumber === 92 &&
            nuclide.neutronNumber === 146 &&
            nuclide.massNumber === 238 &&
            nuclide.symbol === "U"
    )
);

// Compare basic and detailed xenon data
const dataset = JSON.parse(
    await readFile(
        "data/nuclidex.json",
        "utf8"
    )
);

const basicXenon = index.nuclides.filter(
    nuclide => nuclide.atomicNumber === 54
);

const detailedXenon = dataset.nuclides.filter(
    nuclide =>
        nuclide.atomicNumber === 54 &&
        nuclide.stateIndex === 0
);

assert.deepEqual(
    basicXenon.map(
        nuclide => nuclide.massNumber
    ),
    detailedXenon.map(
        nuclide => nuclide.massNumber
    )
);

// Calculate statistics
const elements = new Set(
    index.nuclides.map(
        nuclide => nuclide.atomicNumber
    )
);

console.log("\nBasic nuclide import validation:");

console.table({
    sourceRows: rows.length,
    elements: elements.size,
    totalNuclides: index.nuclides.length,
    uniqueNuclides: identifiers.size,
    xenonBasicRecords: basicXenon.length,
    xenonDetailedGroundStates: detailedXenon.length
});

console.log(
    "\nAll basic nuclide import tests passed."
);