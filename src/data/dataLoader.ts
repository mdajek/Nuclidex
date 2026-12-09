import type {
    NuclearDataset
} from "../types/dataset.js";

import type {
    NuclideIndex
} from "../types/nuclideIndex.js";

import type {
    ValidationIssue,
    ValidationResult
} from "../types/validation.js";

import {
    validateNuclideIndex
} from "../validation/nuclideIndexValidator.js";

import {
    validateNuclearDataset
} from "../validation/nuclearDatasetValidator.js";

import {
    validateCrossDataset
} from "../validation/crossDatasetValidator.js";

const NUCLIDE_INDEX_URL =
    "./data/nuclide-index.json";

const NUCLEAR_DATASET_URL =
    "./data/nuclidex.json";

export class DataValidationError extends Error {

    public readonly issues: ValidationIssue[];

    constructor(
        context: string,
        issues: ValidationIssue[]
    ) {

        super(`Data validation failed: ${context}`);

        this.name = "DataValidationError";
        this.issues = [...issues];
    }
}

function requireValid(
    result: ValidationResult,
    context: string
): void {

    if (!result.valid) {

        throw new DataValidationError(
            context,
            result.issues
        );
    }

    if (result.issues.length > 0) {

        console.warn(
            `Validation warnings: ${context}`,
            result.issues
        );
    }
}

async function loadJson(
    url: string
): Promise<unknown> {

    const response = await fetch(url);

    if (!response.ok) {

        throw new Error(
            `Failed to load ${url}: ` +
            `HTTP ${response.status}`
        );
    }

    return await response.json();
}

export async function loadNuclideIndex():
    Promise<NuclideIndex> {

    const data = await loadJson(
        NUCLIDE_INDEX_URL
    );

    requireValid(
        validateNuclideIndex(data),
        "Nuclide index"
    );

    return data as NuclideIndex;
}

export async function loadNuclearDataset():
    Promise<NuclearDataset> {

    const data = await loadJson(
        NUCLEAR_DATASET_URL
    );

    requireValid(
        validateNuclearDataset(data),
        "Nuclear dataset"
    );

    return data as NuclearDataset;
}

export interface LoadedNuclearData {
    index: NuclideIndex;
    dataset: NuclearDataset;
}

export async function loadNuclearData():
    Promise<LoadedNuclearData> {

    const [index, dataset] = await Promise.all([
        loadNuclideIndex(),
        loadNuclearDataset()
    ]);

    requireValid(
        validateCrossDataset(index, dataset),
        "Cross-dataset validation"
    );

    return {
        index,
        dataset
    };
}