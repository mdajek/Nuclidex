import {
    isRecord,
    isFiniteNumber,
    isNonEmptyString
} from "./validationUtils.js";

export type ValidationErrorReporter = (
    code: string,
    path: string,
    message: string
) => void;

const VALID_QUALIFIERS = new Set<string>([
    "approximate",
    "greater-than",
    "less-than",
    "greater-than-or-equal",
    "less-than-or-equal"
]);

export function validateMeasurement(
    data: unknown,
    path: string,
    sourceIds: ReadonlySet<string>,
    addError: ValidationErrorReporter
): void {

    // Validate measurement object
    if (!isRecord(data)) {

        addError(
            "INVALID_MEASUREMENT",
            path,
            "Expected a measurement object."
        );

        return;
    }

    // Validate numeric value
    if (!isFiniteNumber(data["value"])) {

        addError(
            "INVALID_MEASUREMENT_VALUE",
            `${path}.value`,
            "Expected a finite numeric value."
        );
    }

    // Validate measurement uncertainty
    const uncertainty = data["uncertainty"];

    if (uncertainty !== undefined) {

        validateUncertainty(
            uncertainty,
            `${path}.uncertainty`,
            addError
        );
    }

    // Validate measurement qualifier
    const qualifier = data["qualifier"];

    if (
        qualifier !== undefined &&
        (
            typeof qualifier !== "string" ||
            !VALID_QUALIFIERS.has(qualifier)
        )
    ) {
        addError(
            "INVALID_MEASUREMENT_QUALIFIER",
            `${path}.qualifier`,
            "Unsupported measurement qualifier."
        );
    }

    // Validate estimated value flag
    const estimated = data["estimated"];

    if (
        estimated !== undefined &&
        typeof estimated !== "boolean"
    ) {
        addError(
            "INVALID_ESTIMATED_FLAG",
            `${path}.estimated`,
            "Expected a boolean value."
        );
    }

    // Validate original measurement representation
    const original = data["original"];

    if (original !== undefined) {

        validateOriginalMeasurement(
            original,
            `${path}.original`,
            addError
        );
    }

    // Validate measurement provenance
    const source = data["source"];

    if (source !== undefined) {

        validateMeasurementSource(
            source,
            `${path}.source`,
            sourceIds,
            addError
        );
    }
}

function validateUncertainty(
    data: unknown,
    path: string,
    addError: ValidationErrorReporter
): void {

    if (!isRecord(data)) {

        addError(
            "INVALID_UNCERTAINTY",
            path,
            "Expected an uncertainty object."
        );

        return;
    }

    const kind = data["kind"];

    if (kind === "symmetric") {

        validateUncertaintyValue(
            data["value"],
            `${path}.value`,
            addError
        );

    } else if (kind === "asymmetric") {

        validateUncertaintyValue(
            data["plus"],
            `${path}.plus`,
            addError
        );

        validateUncertaintyValue(
            data["minus"],
            `${path}.minus`,
            addError
        );

    } else {

        addError(
            "INVALID_UNCERTAINTY_KIND",
            `${path}.kind`,
            "Unsupported uncertainty kind."
        );
    }
}

function validateUncertaintyValue(
    value: unknown,
    path: string,
    addError: ValidationErrorReporter
): void {

    if (
        !isFiniteNumber(value) ||
        value < 0
    ) {
        addError(
            "INVALID_UNCERTAINTY_VALUE",
            path,
            "Uncertainty must be a non-negative finite number."
        );
    }
}

function validateOriginalMeasurement(
    data: unknown,
    path: string,
    addError: ValidationErrorReporter
): void {

    if (!isRecord(data)) {

        addError(
            "INVALID_ORIGINAL_MEASUREMENT",
            path,
            "Expected an original measurement object."
        );

        return;
    }

    if (typeof data["value"] !== "string") {

        addError(
            "INVALID_ORIGINAL_VALUE",
            `${path}.value`,
            "Expected the original value as a string."
        );
    }

    for (const field of [
        "uncertainty",
        "unit",
        "qualifier"
    ]) {

        const value = data[field];

        if (
            value !== undefined &&
            typeof value !== "string"
        ) {
            addError(
                "INVALID_ORIGINAL_FIELD",
                `${path}.${field}`,
                "Expected a string."
            );
        }
    }
}

function validateMeasurementSource(
    data: unknown,
    path: string,
    sourceIds: ReadonlySet<string>,
    addError: ValidationErrorReporter
): void {

    if (!isRecord(data)) {

        addError(
            "INVALID_MEASUREMENT_SOURCE",
            path,
            "Expected a measurement source object."
        );

        return;
    }

    const sourceId = data["sourceId"];

    if (!isNonEmptyString(sourceId)) {

        addError(
            "INVALID_SOURCE_ID",
            `${path}.sourceId`,
            "Expected a non-empty source identifier."
        );

    } else if (!sourceIds.has(sourceId)) {

        addError(
            "UNKNOWN_SOURCE",
            `${path}.sourceId`,
            `Unknown data source: ${sourceId}`
        );
    }

    for (const field of ["recordId", "field"]) {

        if (!isNonEmptyString(data[field])) {

            addError(
                "INVALID_PROVENANCE_FIELD",
                `${path}.${field}`,
                "Expected a non-empty string."
            );
        }
    }

    const fieldGroup = data["fieldGroup"];

    if (
        fieldGroup !== undefined &&
        fieldGroup !== "ground_states" &&
        fieldGroup !== "levels" &&
        fieldGroup !== "states"
    ) {
        addError(
            "INVALID_SOURCE_FIELD_GROUP",
            `${path}.fieldGroup`,
            "Unsupported source field group."
        );
    }

    for (const field of [
        "version",
        "extractionDate",
        "ensdfPublicationCutoff",
        "ensdfAuthors"
    ]) {

        const value = data[field];

        if (
            value !== undefined &&
            typeof value !== "string"
        ) {
            addError(
                "INVALID_PROVENANCE_FIELD",
                `${path}.${field}`,
                "Expected a string."
            );
        }
    }
}