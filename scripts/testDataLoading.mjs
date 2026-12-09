import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

import {
    loadNuclideIndex,
    loadNuclearDataset,
    loadNuclearData
} from "../dist/data/dataLoader.js";

import {
    NuclearDataRepository
} from "../dist/data/nuclearDataRepository.js";

// Load generated JSON files
const index = JSON.parse(
    await readFile(
        "data/nuclide-index.json",
        "utf8"
    )
);

const dataset = JSON.parse(
    await readFile(
        "data/nuclidex.json",
        "utf8"
    )
);

// Preserve the original fetch function
const originalFetch = globalThis.fetch;

const requestedUrls = [];

try {

    // Mock successful HTTP responses
    globalThis.fetch = async (url) => {

        requestedUrls.push(url);

        if (url === "./data/nuclide-index.json") {
            return new Response(
                JSON.stringify(index),
                { status: 200 }
            );
        }

        if (url === "./data/nuclidex.json") {
            return new Response(
                JSON.stringify(dataset),
                { status: 200 }
            );
        }

        return new Response(
            "Not found",
            { status: 404 }
        );
    };

    // Test individual loaders
    assert.deepEqual(
        await loadNuclideIndex(),
        index
    );

    assert.deepEqual(
        await loadNuclearDataset(),
        dataset
    );

    requestedUrls.length = 0;

    // Test combined data loading
    const loaded = await loadNuclearData();

    assert.deepEqual(loaded.index, index);
    assert.deepEqual(loaded.dataset, dataset);

    assert.deepEqual(
        requestedUrls.sort(),
        [
            "./data/nuclide-index.json",
            "./data/nuclidex.json"
        ].sort()
    );

    // Simulate HTTP 404
    globalThis.fetch = async () =>
        new Response(
            "Not found",
            { status: 404 }
        );

    await assert.rejects(
        () => loadNuclideIndex(),
        /HTTP 404/
    );

    // Simulate HTTP 500
    globalThis.fetch = async () =>
        new Response(
            "Internal server error",
            { status: 500 }
        );

    await assert.rejects(
        () => loadNuclearDataset(),
        /HTTP 500/
    );

    // Simulate invalid JSON
    globalThis.fetch = async () =>
        new Response(
            "Invalid JSON",
            { status: 200 }
        );

    await assert.rejects(
        () => loadNuclearData(),
        SyntaxError
    );

    // Simulate a network failure
    globalThis.fetch = async () => {
        throw new TypeError("Network error");
    };

    await assert.rejects(
        () => loadNuclearData(),
        /Network error/
    );

} finally {

    // Restore the original fetch function
    globalThis.fetch = originalFetch;
}

console.log("All data loader tests passed.");

// Initialize repository
const repository =
    new NuclearDataRepository(
        index,
        dataset
    );

// Verify all basic nuclides
assert.equal(
    repository.getAllBasicNuclides().length,
    index.nuclides.length
);

// Verify hydrogen
const hydrogen =
    repository.getBasicNuclide(1, 1);

assert.ok(hydrogen);
assert.equal(hydrogen.symbol, "H");
assert.equal(hydrogen.neutronNumber, 0);

// Verify uranium
const uranium =
    repository.getBasicNuclide(92, 238);

assert.ok(uranium);
assert.equal(uranium.symbol, "U");
assert.equal(uranium.neutronNumber, 146);

// Uranium has no detailed data yet
assert.equal(
    repository.hasDetailedData(92, 238),
    false
);

assert.equal(
    repository.getGroundState(92, 238),
    undefined
);

// Verify xenon ground state
const xenon =
    repository.getGroundState(54, 135);

assert.ok(xenon);
assert.equal(xenon.stateIndex, 0);

assert.equal(
    repository.hasDetailedData(54, 135),
    true
);

// Verify default state index
assert.equal(
    repository.getNuclide(54, 135),
    xenon
);

// Verify Xe-135m
const isomer =
    repository.getNuclide(54, 135, 1);

assert.ok(isomer);
assert.equal(isomer.stateIndex, 1);
assert.equal(isomer.levelIndex, 2);

// Verify isomer collection
const isomers =
    repository.getIsomers(54, 135);

assert.equal(isomers.length, 1);
assert.equal(isomers[0], isomer);

// Verify Xe-135 energy levels
const levels =
    repository.getEnergyLevels(54, 135);

const expectedLevels =
    dataset.energyLevels.filter(
        level =>
            level.atomicNumber === 54 &&
            level.massNumber === 135
    );

assert.deepEqual(
    levels,
    expectedLevels
);

// Verify individual energy level
const isomerLevel =
    repository.getEnergyLevel(54, 135, 2);

assert.ok(isomerLevel);
assert.equal(isomerLevel.stateIndex, 1);

// Verify standalone Xe-133n
const standalone =
    repository.getNuclide(54, 133, 2);

assert.ok(standalone);

assert.equal(
    standalone.levelIndex,
    undefined
);

// Verify isomer sorting
assert.deepEqual(
    repository.getIsomers(54, 133).map(
        state => state.stateIndex
    ),
    [1, 2]
);

// Verify missing records
assert.equal(
    repository.getBasicNuclide(999, 999),
    undefined
);

assert.equal(
    repository.getNuclide(54, 135, 999),
    undefined
);

assert.equal(
    repository.getEnergyLevel(54, 135, 999),
    undefined
);

assert.deepEqual(
    repository.getIsomers(92, 238),
    []
);

assert.deepEqual(
    repository.getEnergyLevels(92, 238),
    []
);

// Print summary
console.log("\nData loading validation:");

console.table({
    basicNuclides:
        repository.getAllBasicNuclides().length,

    detailedNuclides:
        dataset.nuclides.length,

    energyLevels:
        dataset.energyLevels.length,

    xe135Isomers:
        isomers.length,

    xe135EnergyLevels:
        levels.length,

    xe133Isomers:
        repository.getIsomers(54, 133).length,

    standaloneIsomerAvailable:
        standalone !== undefined
});

console.log(
    "\nAll nuclear data repository tests passed."
);

console.log(
    "\nAll data loading tests passed."
);