import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

import {
    validateNuclideIndex
} from "../dist/validation/nuclideIndexValidator.js";

import {
    validateNuclearDataset
} from "../dist/validation/nuclearDatasetValidator.js";

import {
    validateCrossDataset
} from "../dist/validation/crossDatasetValidator.js";

import {
    loadNuclideIndex,
    loadNuclearDataset,
    loadNuclearData,
    DataValidationError
} from "../dist/data/dataLoader.js";

// Load real datasets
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

// Verify that valid data passes validation
function assertValid(result) {

    assert.equal(
        result.valid,
        true,
        JSON.stringify(result.issues, null, 4)
    );
}

// Verify a specific validation error
function assertInvalid(result, code) {

    assert.equal(result.valid, false);

    assert.ok(
        result.issues.some(
            issue =>
                issue.severity === "error" &&
                issue.code === code
        ),
        `Expected validation error: ${code}`
    );
}

// Validate real datasets
const indexResult =
    validateNuclideIndex(index);

const datasetResult =
    validateNuclearDataset(dataset);

const crossResult =
    validateCrossDataset(index, dataset);

assertValid(indexResult);
assertValid(datasetResult);
assertValid(crossResult);

console.log("Real datasets passed validation.");

// Reject an invalid root object
assertInvalid(
    validateNuclideIndex(null),
    "INVALID_ROOT"
);

assertInvalid(
    validateNuclearDataset([]),
    "INVALID_ROOT"
);

// Reject an unsupported schema version
assertInvalid(
    validateNuclideIndex({
        ...index,
        schemaVersion: 999
    }),
    "UNSUPPORTED_SCHEMA_VERSION"
);

// Reject an invalid mass number
const invalidMass = structuredClone(index);

invalidMass.nuclides[0].massNumber += 1;

assertInvalid(
    validateNuclideIndex(invalidMass),
    "MASS_NUMBER_MISMATCH"
);

// Reject invalid data types
const invalidType = structuredClone(index);

invalidType.nuclides[0].atomicNumber = "1";

assertInvalid(
    validateNuclideIndex(invalidType),
    "INVALID_ATOMIC_NUMBER"
);

// Reject duplicate basic nuclides
const duplicateBasic = structuredClone(index);

duplicateBasic.nuclides.push(
    structuredClone(duplicateBasic.nuclides[0])
);

assertInvalid(
    validateNuclideIndex(duplicateBasic),
    "DUPLICATE_NUCLIDE"
);

// Reject duplicate nuclear states
const duplicateState = structuredClone(dataset);

duplicateState.nuclides.push(
    structuredClone(duplicateState.nuclides[0])
);

assertInvalid(
    validateNuclearDataset(duplicateState),
    "DUPLICATE_NUCLIDE"
);

// Reject invalid half-life
const invalidHalfLife = structuredClone(dataset);

invalidHalfLife.nuclides[0].halfLifeSeconds = {
    value: -10
};

assertInvalid(
    validateNuclearDataset(invalidHalfLife),
    "MEASUREMENT_OUT_OF_RANGE"
);

// Reject negative uncertainty
const invalidUncertainty = structuredClone(dataset);

invalidUncertainty.nuclides[0].halfLifeSeconds = {
    value: 100,
    uncertainty: {
        kind: "symmetric",
        value: -5
    }
};

assertInvalid(
    validateNuclearDataset(invalidUncertainty),
    "INVALID_UNCERTAINTY_VALUE"
);

// Reject unknown measurement sources
const invalidSource = structuredClone(dataset);

invalidSource.nuclides[0].halfLifeSeconds = {
    value: 100,
    source: {
        sourceId: "unknown-source",
        recordId: "example",
        field: "halfLife"
    }
};

assertInvalid(
    validateNuclearDataset(invalidSource),
    "UNKNOWN_SOURCE"
);

// Reject invalid decay intensity
const invalidDecay = structuredClone(dataset);

invalidDecay.nuclides[0].decays = [
    {
        mode: "beta-minus",
        branchingRatio: {
            value: 1.5
        }
    }
];

assertInvalid(
    validateNuclearDataset(invalidDecay),
    "MEASUREMENT_OUT_OF_RANGE"
);

// Reject missing basic nuclides
const missingBasic = structuredClone(index);

missingBasic.nuclides =
    missingBasic.nuclides.filter(
        nuclide =>
            !(
                nuclide.atomicNumber === 54 &&
                nuclide.massNumber === 135
            )
    );

assertInvalid(
    validateCrossDataset(missingBasic, dataset),
    "MISSING_BASIC_NUCLIDE"
);

// Reject missing energy levels
const missingLevel = structuredClone(dataset);

missingLevel.energyLevels =
    missingLevel.energyLevels.filter(
        level =>
            !(
                level.atomicNumber === 54 &&
                level.massNumber === 135 &&
                level.levelIndex === 2
            )
    );

assertInvalid(
    validateCrossDataset(index, missingLevel),
    "MISSING_ENERGY_LEVEL"
);

// Test standalone Xe-133n
const standalone = dataset.nuclides.find(
    nuclide =>
        nuclide.atomicNumber === 54 &&
        nuclide.massNumber === 133 &&
        nuclide.stateIndex === 2
);

assert.ok(standalone);

assert.equal(
    standalone.levelIndex,
    undefined
);

// Test validation integrated with the loader
const originalFetch = globalThis.fetch;

function mockData(indexData, datasetData) {

    globalThis.fetch = async (url) => {

        if (url === "./data/nuclide-index.json") {

            return new Response(
                JSON.stringify(indexData),
                { status: 200 }
            );
        }

        if (url === "./data/nuclidex.json") {

            return new Response(
                JSON.stringify(datasetData),
                { status: 200 }
            );
        }

        return new Response(
            "Not found",
            { status: 404 }
        );
    };
}

function hasValidationError(code) {

    return error =>
        error instanceof DataValidationError &&
        error.issues.some(
            issue => issue.code === code
        );
}

try {

    // Load valid data
    mockData(index, dataset);

    const loaded = await loadNuclearData();

    assert.deepEqual(loaded.index, index);
    assert.deepEqual(loaded.dataset, dataset);

    // Reject invalid basic index
    mockData(invalidMass, dataset);

    await assert.rejects(
        () => loadNuclideIndex(),
        hasValidationError(
            "MASS_NUMBER_MISMATCH"
        )
    );

    // Reject invalid detailed data
    mockData(index, invalidHalfLife);

    await assert.rejects(
        () => loadNuclearDataset(),
        hasValidationError(
            "MEASUREMENT_OUT_OF_RANGE"
        )
    );

    // Reject inconsistent datasets
    mockData(missingBasic, dataset);

    await assert.rejects(
        () => loadNuclearData(),
        hasValidationError(
            "MISSING_BASIC_NUCLIDE"
        )
    );

} finally {

    globalThis.fetch = originalFetch;
}

// Print final summary
console.log("\nData validation summary:");

console.table({
    nuclideIndexValid: indexResult.valid,
    nuclearDatasetValid: datasetResult.valid,
    crossDatasetValid: crossResult.valid,

    indexIssues: indexResult.issues.length,
    datasetIssues: datasetResult.issues.length,
    crossDatasetIssues: crossResult.issues.length,

    standaloneIsomerValid:
        standalone !== undefined,

    invalidDataRejected: true
});

console.log(
    "\nAll data validation tests passed."
);