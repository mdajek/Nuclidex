import type {
    NuclideIndex
} from "../types/nuclideIndex.js";

import type {
    NuclearDataset
} from "../types/dataset.js";

import type {
    ValidationIssue,
    ValidationResult
} from "../types/validation.js";

import {
    createValidationResult
} from "./validationUtils.js";

function createNuclideKey(
    atomicNumber: number,
    massNumber: number
): string {

    return `${atomicNumber}:${massNumber}`;
}

function createRecordKey(
    atomicNumber: number,
    massNumber: number,
    index: number
): string {

    return `${atomicNumber}:${massNumber}:${index}`;
}

export function validateCrossDataset(
    index: NuclideIndex,
    dataset: NuclearDataset
): ValidationResult {

    const issues: ValidationIssue[] = [];

    function addError(
        code: string,
        path: string,
        message: string
    ): void {

        issues.push({
            severity: "error",
            code,
            path,
            message
        });
    }

    // Index basic nuclides
    const basicNuclides = new Map(
        index.nuclides.map(nuclide => [
            createNuclideKey(
                nuclide.atomicNumber,
                nuclide.massNumber
            ),
            nuclide
        ])
    );

    // Index chemical elements
    const elements = new Map(
        dataset.elements.map(element => [
            element.atomicNumber,
            element
        ])
    );

    // Index nuclear states
    const nuclearStates = new Map(
        dataset.nuclides.map(nuclide => [
            createRecordKey(
                nuclide.atomicNumber,
                nuclide.massNumber,
                nuclide.stateIndex
            ),
            nuclide
        ])
    );

    // Index energy levels
    const energyLevels = new Map(
        dataset.energyLevels.map(level => [
            createRecordKey(
                level.atomicNumber,
                level.massNumber,
                level.levelIndex
            ),
            level
        ])
    );

    // Validate nuclear states
    for (const [i, nuclide] of dataset.nuclides.entries()) {

        const path = `nuclides[${i}]`;

        const z = nuclide.atomicNumber;
        const a = nuclide.massNumber;

        const key = createNuclideKey(z, a);

        const basicNuclide =
            basicNuclides.get(key);

        const element = elements.get(z);

        // Verify existence in the basic index
        if (basicNuclide === undefined) {

            addError(
                "MISSING_BASIC_NUCLIDE",
                path,
                `Basic nuclide ${key} does not exist.`
            );

        } else if (
            element !== undefined &&
            basicNuclide.symbol !== element.symbol
        ) {

            addError(
                "ELEMENT_SYMBOL_MISMATCH",
                path,
                `Element symbol mismatch for Z=${z}.`
            );
        }

        // Every nuclear state must have a ground state
        const groundStateKey =
            createRecordKey(z, a, 0);

        if (!nuclearStates.has(groundStateKey)) {

            addError(
                "MISSING_GROUND_STATE",
                path,
                `Ground state ${groundStateKey} does not exist.`
            );
        }

        // Standalone isomers may have no levelIndex
        if (nuclide.levelIndex === undefined) {
            continue;
        }

        // Validate ground-state level assignment
        if (
            nuclide.stateIndex === 0 &&
            nuclide.levelIndex !== 0
        ) {

            addError(
                "INVALID_GROUND_STATE_LINK",
                `${path}.levelIndex`,
                "Ground state must reference level zero."
            );
        }

        if (
            nuclide.stateIndex > 0 &&
            nuclide.levelIndex === 0
        ) {

            addError(
                "INVALID_ISOMER_LINK",
                `${path}.levelIndex`,
                "Isomer cannot reference level zero."
            );
        }

        // Verify energy level reference
        const levelKey = createRecordKey(
            z,
            a,
            nuclide.levelIndex
        );

        const level = energyLevels.get(levelKey);

        if (level === undefined) {

            addError(
                "MISSING_ENERGY_LEVEL",
                `${path}.levelIndex`,
                `Energy level ${levelKey} does not exist.`
            );

        } else if (
            level.stateIndex !== nuclide.stateIndex
        ) {

            addError(
                "STATE_LEVEL_MISMATCH",
                `${path}.levelIndex`,
                "Energy level references a different nuclear state."
            );
        }
    }

    // Validate energy levels and reverse references
    for (const [i, level] of dataset.energyLevels.entries()) {

        const path = `energyLevels[${i}]`;

        const z = level.atomicNumber;
        const a = level.massNumber;

        // Verify parent ground state
        const groundStateKey =
            createRecordKey(z, a, 0);

        if (!nuclearStates.has(groundStateKey)) {

            addError(
                "ORPHAN_ENERGY_LEVEL",
                path,
                `Missing ground state for energy level ${z}:${a}.`
            );
        }

        // Ordinary levels may have no stateIndex
        if (level.stateIndex === undefined) {
            continue;
        }

        const stateKey = createRecordKey(
            z,
            a,
            level.stateIndex
        );

        const nuclide =
            nuclearStates.get(stateKey);

        if (nuclide === undefined) {

            addError(
                "MISSING_NUCLEAR_STATE",
                `${path}.stateIndex`,
                `Nuclear state ${stateKey} does not exist.`
            );

        } else if (
            nuclide.levelIndex !== level.levelIndex
        ) {

            addError(
                "LEVEL_STATE_MISMATCH",
                `${path}.stateIndex`,
                "Nuclear state references a different energy level."
            );
        }
    }

    return createValidationResult(issues);
}