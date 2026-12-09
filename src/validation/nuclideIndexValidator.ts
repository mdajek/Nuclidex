import type {
    ValidationIssue,
    ValidationResult
} from "../types/validation.js";

import {
    isRecord,
    isPositiveInteger,
    isNonNegativeInteger,
    isNonEmptyString,
    createValidationResult
} from "./validationUtils.js";

export function validateNuclideIndex(
    data: unknown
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

    // Validate root object
    if (!isRecord(data)) {

        addError(
            "INVALID_ROOT",
            "$",
            "Nuclide index must be an object."
        );

        return createValidationResult(issues);
    }

    // Validate schema version
    if (data["schemaVersion"] !== 1) {

        addError(
            "UNSUPPORTED_SCHEMA_VERSION",
            "schemaVersion",
            "Expected schema version 1."
        );
    }

    // Validate generation timestamp
    const generatedAt = data["generatedAt"];

    if (
        generatedAt !== undefined &&
        (
            typeof generatedAt !== "string" ||
            !Number.isFinite(Date.parse(generatedAt))
        )
    ) {
        addError(
            "INVALID_TIMESTAMP",
            "generatedAt",
            "Invalid generation timestamp."
        );
    }

    // Validate data sources
    const sources = data["sources"];

    if (
        !Array.isArray(sources) ||
        sources.length === 0
    ) {
        addError(
            "INVALID_SOURCES",
            "sources",
            "Expected a non-empty source array."
        );

    } else {

        const sourceIds = new Set<string>();

        for (const [index, source] of sources.entries()) {

            const path = `sources[${index}]`;

            if (!isRecord(source)) {

                addError(
                    "INVALID_SOURCE",
                    path,
                    "Expected a source object."
                );

                continue;
            }

            const id = source["id"];

            if (!isNonEmptyString(id)) {

                addError(
                    "INVALID_SOURCE_ID",
                    `${path}.id`,
                    "Expected a non-empty source identifier."
                );

            } else if (sourceIds.has(id)) {

                addError(
                    "DUPLICATE_SOURCE",
                    `${path}.id`,
                    `Duplicate source identifier: ${id}`
                );

            } else {

                sourceIds.add(id);
            }

            for (const field of ["name", "url"]) {

                if (!isNonEmptyString(source[field])) {

                    addError(
                        "INVALID_SOURCE_FIELD",
                        `${path}.${field}`,
                        `Invalid source ${field}.`
                    );
                }
            }

            for (const field of ["version", "extractionDate"]) {

                const value = source[field];

                if (
                    value !== undefined &&
                    !isNonEmptyString(value)
                ) {
                    addError(
                        "INVALID_SOURCE_FIELD",
                        `${path}.${field}`,
                        `Invalid source ${field}.`
                    );
                }
            }
        }
    }

    // Validate nuclide array
    const nuclides = data["nuclides"];

    if (
        !Array.isArray(nuclides) ||
        nuclides.length === 0
    ) {
        addError(
            "INVALID_NUCLIDES",
            "nuclides",
            "Expected a non-empty nuclide array."
        );

        return createValidationResult(issues);
    }

    const identifiers = new Set<string>();

    const symbolsByAtomicNumber =
        new Map<number, string>();

    const atomicNumbersBySymbol =
        new Map<string, number>();

    // Validate individual nuclides
    for (const [index, nuclide] of nuclides.entries()) {

        const path = `nuclides[${index}]`;

        if (!isRecord(nuclide)) {

            addError(
                "INVALID_NUCLIDE",
                path,
                "Expected a nuclide object."
            );

            continue;
        }

        const z = nuclide["atomicNumber"];
        const n = nuclide["neutronNumber"];
        const a = nuclide["massNumber"];
        const symbol = nuclide["symbol"];

        // Validate proton number
        if (!isPositiveInteger(z)) {

            addError(
                "INVALID_ATOMIC_NUMBER",
                `${path}.atomicNumber`,
                "Atomic number must be a positive integer."
            );
        }

        // Validate neutron number
        if (!isNonNegativeInteger(n)) {

            addError(
                "INVALID_NEUTRON_NUMBER",
                `${path}.neutronNumber`,
                "Neutron number must be a non-negative integer."
            );
        }

        // Validate mass number
        if (!isPositiveInteger(a)) {

            addError(
                "INVALID_MASS_NUMBER",
                `${path}.massNumber`,
                "Mass number must be a positive integer."
            );
        }

        // Validate symbol format
        if (
            typeof symbol !== "string" ||
            !/^[A-Z][a-z]{0,2}$/.test(symbol)
        ) {
            addError(
                "INVALID_SYMBOL",
                `${path}.symbol`,
                "Invalid element symbol format."
            );
        }

        // Validate nuclear identity
        if (
            isPositiveInteger(z) &&
            isNonNegativeInteger(n)
        ) {

            if (
                !Number.isSafeInteger(z + n) ||
                a !== z + n
            ) {
                addError(
                    "MASS_NUMBER_MISMATCH",
                    `${path}.massNumber`,
                    "Mass number must equal Z + N."
                );
            }

            const identifier = `${z}:${n}`;

            if (identifiers.has(identifier)) {

                addError(
                    "DUPLICATE_NUCLIDE",
                    path,
                    `Duplicate nuclide: ${identifier}`
                );

            } else {

                identifiers.add(identifier);
            }
        }

        // Validate element symbol consistency
        if (
            isPositiveInteger(z) &&
            typeof symbol === "string" &&
            /^[A-Z][a-z]{0,2}$/.test(symbol)
        ) {

            const existingSymbol =
                symbolsByAtomicNumber.get(z);

            if (
                existingSymbol !== undefined &&
                existingSymbol !== symbol
            ) {
                addError(
                    "INCONSISTENT_ELEMENT_SYMBOL",
                    `${path}.symbol`,
                    `Inconsistent symbol for Z = ${z}.`
                );

            } else {

                symbolsByAtomicNumber.set(
                    z,
                    symbol
                );
            }

            const existingAtomicNumber =
                atomicNumbersBySymbol.get(symbol);

            if (
                existingAtomicNumber !== undefined &&
                existingAtomicNumber !== z
            ) {
                addError(
                    "INCONSISTENT_ATOMIC_NUMBER",
                    `${path}.atomicNumber`,
                    `Inconsistent atomic number for ${symbol}.`
                );

            } else {

                atomicNumbersBySymbol.set(
                    symbol,
                    z
                );
            }
        }
    }

    return createValidationResult(issues);
}