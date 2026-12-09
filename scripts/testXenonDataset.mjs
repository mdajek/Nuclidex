import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const text = await readFile(
    "data/nuclidex.json",
    "utf8"
);

const dataset = JSON.parse(text);

// Validate dataset structure
assert.equal(dataset.schemaVersion, 1);

assert.ok(
    Number.isFinite(
        Date.parse(dataset.generatedAt)
    )
);

assert.ok(Array.isArray(dataset.elements));
assert.ok(Array.isArray(dataset.nuclides));
assert.ok(Array.isArray(dataset.energyLevels));
assert.ok(Array.isArray(dataset.sources));

// Validate xenon element
assert.equal(dataset.elements.length, 1);
assert.equal(dataset.elements[0].atomicNumber, 54);
assert.equal(dataset.elements[0].symbol, "Xe");

// Validate dataset dimensions
assert.equal(dataset.nuclides.length, 58);
assert.equal(dataset.energyLevels.length, 3558);

const groundStates = dataset.nuclides.filter(
    nuclide => nuclide.stateIndex === 0
);

const isomers = dataset.nuclides.filter(
    nuclide => nuclide.stateIndex > 0
);

assert.equal(groundStates.length, 43);
assert.equal(isomers.length, 15);

// Validate isotope range
assert.deepEqual(
    groundStates.map(
        nuclide => nuclide.massNumber
    ),
    Array.from(
        { length: 43 },
        (_, index) => 108 + index
    )
);

// Create nuclear state identifiers
function nuclideKey(record) {
    return `${record.atomicNumber}:` +
        `${record.massNumber}:` +
        `${record.stateIndex}`;
}

// Create energy level identifiers
function levelKey(record) {
    return `${record.atomicNumber}:` +
        `${record.massNumber}:` +
        `${record.levelIndex}`;
}

// Index nuclear states
const nuclideIndex = new Map(
    dataset.nuclides.map(
        nuclide => [
            nuclideKey(nuclide),
            nuclide
        ]
    )
);

// Index energy levels
const levelIndex = new Map(
    dataset.energyLevels.map(
        level => [
            levelKey(level),
            level
        ]
    )
);

// Reject duplicate identifiers
assert.equal(
    nuclideIndex.size,
    dataset.nuclides.length
);

assert.equal(
    levelIndex.size,
    dataset.energyLevels.length
);

// Validate nuclides
for (const nuclide of dataset.nuclides) {

    assert.equal(nuclide.atomicNumber, 54);

    assert.ok(
        Number.isInteger(nuclide.massNumber)
    );

    assert.ok(
        Number.isInteger(nuclide.stateIndex) &&
        nuclide.stateIndex >= 0
    );

    // Every isomer must have a ground state
    assert.ok(
        nuclideIndex.has(
            nuclideKey({
                ...nuclide,
                stateIndex: 0
            })
        )
    );

    // Validate linked energy level
    if (nuclide.levelIndex !== undefined) {

        const level = levelIndex.get(
            levelKey(nuclide)
        );

        assert.ok(
            level,
            `Missing level: ${levelKey(nuclide)}`
        );

        assert.equal(
            level.stateIndex,
            nuclide.stateIndex
        );
    }

    // Validate half-life
    if (nuclide.halfLifeSeconds !== undefined) {
        assert.ok(
            Number.isFinite(
                nuclide.halfLifeSeconds.value
            ) &&
            nuclide.halfLifeSeconds.value > 0
        );
    }
}

// Validate energy levels
for (const level of dataset.energyLevels) {

    assert.equal(level.atomicNumber, 54);

    assert.ok(
        Number.isInteger(level.levelIndex) &&
        level.levelIndex >= 0
    );

    // Every level must belong to a known isotope
    assert.ok(
        nuclideIndex.has(
            nuclideKey({
                ...level,
                stateIndex: 0
            })
        )
    );

    // Validate reverse state references
    if (level.stateIndex !== undefined) {

        const nuclide = nuclideIndex.get(
            nuclideKey(level)
        );

        assert.ok(nuclide);

        assert.equal(
            nuclide.levelIndex,
            level.levelIndex
        );
    }
}

// Validate standalone isomers
const standaloneIsomers = isomers.filter(
    nuclide => nuclide.levelIndex === undefined
);

assert.equal(standaloneIsomers.length, 1);

const standalone = standaloneIsomers[0];

assert.equal(standalone.massNumber, 133);
assert.equal(standalone.stateIndex, 2);

assert.equal(
    Object.hasOwn(standalone, "levelIndex"),
    false
);

// Validate registered data sources
const sourceIds = new Set(
    dataset.sources.map(source => source.id)
);

assert.equal(sourceIds.size, dataset.sources.length);
assert.equal(sourceIds.size, 2);

assert.ok(sourceIds.has("iaea-livechart"));
assert.ok(sourceIds.has("nubase-2026"));

// Recursively validate source references
function validateSourceReferences(value) {

    if (value === null || typeof value !== "object") {
        return;
    }

    if (Object.hasOwn(value, "sourceId")) {

        assert.ok(
            sourceIds.has(value.sourceId),
            `Unknown source: ${value.sourceId}`
        );
    }

    for (const child of Object.values(value)) {
        validateSourceReferences(child);
    }
}

validateSourceReferences(dataset);

// Validate decay reports for all isomers
for (const isomer of isomers) {

    assert.ok(
        isomer.decayReports?.some(
            report =>
                report.sourceId === "nubase-2026"
        )
    );
}

// Read integration issues
const issues = JSON.parse(
    await readFile(
        "data/raw/xenon-integration-issues.json",
        "utf8"
    )
);

assert.ok(Array.isArray(issues));

validateSourceReferences(issues);

// Display final validation summary
console.log("\nXenon dataset validation:");

console.table({
    schemaVersion: dataset.schemaVersion,
    elements: dataset.elements.length,
    groundStates: groundStates.length,
    isomers: isomers.length,
    matchedIsomers:
        isomers.length - standaloneIsomers.length,
    standaloneIsomers: standaloneIsomers.length,
    totalNuclides: dataset.nuclides.length,
    energyLevels: dataset.energyLevels.length,
    uniqueNuclides: nuclideIndex.size,
    uniqueEnergyLevels: levelIndex.size,
    sources: sourceIds.size,
    integrationIssues: issues.length
});

console.log(
    "\nAll xenon dataset validation tests passed."
);