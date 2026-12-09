import type {
    ValidationIssue,
    ValidationResult
} from "../types/validation.js";

import {
    isRecord,
    isFiniteNumber,
    isPositiveInteger,
    isNonNegativeInteger,
    isNonEmptyString,
    createValidationResult
} from "./validationUtils.js";

import {
    validateMeasurement
} from "./measurementValidator.js";

const MEASUREMENT_FIELDS = [
    "halfLifeSeconds",
    "excitationEnergyKeV",
    "relativeEnergyKeV",
    "atomicMassU",
    "massExcessKeV",
    "bindingEnergyPerNucleonKeV",
    "neutronSeparationEnergyKeV",
    "protonSeparationEnergyKeV",
    "chargeRadiusFm",
    "magneticDipoleMomentMuN",
    "electricQuadrupoleMomentBarn",
    "naturalAbundance"
] as const;

const Q_VALUE_FIELDS = [
    "betaMinusKeV",
    "betaDelayedNeutronKeV",
    "alphaKeV",
    "electronCaptureKeV"
] as const;

const DECAY_MODES = new Set<string>([
    "alpha",
    "beta-minus",
    "beta-plus",
    "electron-capture",
    "double-beta-minus",
    "double-beta-plus",
    "double-electron-capture",
    "double-beta-plus-family",
    "electron-capture-beta-plus",
    "electron-capture-beta-plus-combined",
    "proton-emission",
    "neutron-emission",
    "two-proton-emission",
    "two-neutron-emission",
    "beta-delayed-neutron",
    "beta-delayed-two-neutrons",
    "beta-delayed-proton",
    "electron-capture-delayed-proton",
    "isomeric-transition",
    "spontaneous-fission",
    "cluster-decay",
    "unknown"
]);

export function validateNuclearDataset(
    data: unknown
): ValidationResult {

    const issues: ValidationIssue[] = [];

    const sourceIds = new Set<string>();

    const elementNumbers = new Set<number>();

    const stateKeys = new Set<string>();

    const levelKeys = new Set<string>();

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

    // Validate arrays containing objects
    function records(
        value: unknown,
        path: string,
        nonEmpty = false
    ): {
        record: Record<string, unknown>;
        path: string;
    }[] {

        if (
            !Array.isArray(value) ||
            (nonEmpty && value.length === 0)
        ) {
            addError(
                "INVALID_ARRAY",
                path,
                "Invalid or missing array."
            );

            return [];
        }

        const result: {
            record: Record<string, unknown>;
            path: string;
        }[] = [];

        for (const [index, item] of value.entries()) {

            const itemPath = `${path}[${index}]`;

            if (!isRecord(item)) {

                addError(
                    "INVALID_RECORD",
                    itemPath,
                    "Expected an object."
                );

                continue;
            }

            result.push({
                record: item,
                path: itemPath
            });
        }

        return result;
    }

    // Validate a measurement and its physical range
    function checkMeasurement(
        value: unknown,
        path: string,
        range?: (value: number) => boolean
    ): void {

        validateMeasurement(
            value,
            path,
            sourceIds,
            addError
        );

        if (
            range !== undefined &&
            isRecord(value) &&
            isFiniteNumber(value["value"]) &&
            !range(value["value"])
        ) {
            addError(
                "MEASUREMENT_OUT_OF_RANGE",
                `${path}.value`,
                "Measurement is outside the permitted range."
            );
        }
    }

    // Validate a reference to a registered source
    function checkSource(
        value: unknown,
        path: string
    ): void {

        if (
            !isNonEmptyString(value) ||
            !sourceIds.has(value)
        ) {
            addError(
                "UNKNOWN_SOURCE",
                path,
                "Invalid or unknown source identifier."
            );
        }
    }

    // Validate nuclear identity
    function checkIdentity(
        record: Record<string, unknown>,
        path: string
    ): boolean {

        const z = record["atomicNumber"];
        const a = record["massNumber"];

        if (!isPositiveInteger(z)) {

            addError(
                "INVALID_ATOMIC_NUMBER",
                `${path}.atomicNumber`,
                "Expected a positive integer."
            );

            return false;
        }

        if (
            !isPositiveInteger(a) ||
            a < z
        ) {
            addError(
                "INVALID_MASS_NUMBER",
                `${path}.massNumber`,
                "Mass number must be at least Z."
            );

            return false;
        }

        if (!elementNumbers.has(z)) {

            addError(
                "UNKNOWN_ELEMENT",
                `${path}.atomicNumber`,
                `Element Z=${z} is not registered.`
            );
        }

        return true;
    }

    // Validate decay modes
    function checkDecayMode(
        value: unknown,
        path: string
    ): void {

        if (
            typeof value !== "string" ||
            !DECAY_MODES.has(value)
        ) {
            addError(
                "INVALID_DECAY_MODE",
                path,
                "Unsupported decay mode."
            );
        }
    }

    // Validate the main decay set
    function checkDecays(
        value: unknown,
        path: string
    ): void {

        for (const item of records(value, path)) {

            const decay = item.record;

            checkDecayMode(
                decay["mode"],
                `${item.path}.mode`
            );

            if (decay["branchingRatio"] !== undefined) {

                checkMeasurement(
                    decay["branchingRatio"],
                    `${item.path}.branchingRatio`,
                    value => value >= 0 && value <= 1
                );
            }

            if (decay["qValueKeV"] !== undefined) {

                checkMeasurement(
                    decay["qValueKeV"],
                    `${item.path}.qValueKeV`
                );
            }

            const daughter = decay["daughter"];

            if (daughter !== undefined) {

                if (
                    !isRecord(daughter) ||
                    !isNonNegativeInteger(
                        daughter["atomicNumber"]
                    ) ||
                    !isPositiveInteger(
                        daughter["massNumber"]
                    ) ||
                    daughter["massNumber"] <
                        daughter["atomicNumber"] ||
                    (
                        daughter["stateIndex"] !== undefined &&
                        !isNonNegativeInteger(
                            daughter["stateIndex"]
                        )
                    )
                ) {
                    addError(
                        "INVALID_DAUGHTER",
                        `${item.path}.daughter`,
                        "Invalid daughter nuclide."
                    );
                }
            }

            if (
                decay["sourceMode"] !== undefined &&
                typeof decay["sourceMode"] !== "string"
            ) {
                addError(
                    "INVALID_SOURCE_MODE",
                    `${item.path}.sourceMode`,
                    "Expected a string."
                );
            }
        }
    }

    // Validate source decay reports
    function checkDecayReports(
        value: unknown,
        path: string
    ): void {

        for (const item of records(value, path)) {

            const report = item.record;

            checkSource(
                report["sourceId"],
                `${item.path}.sourceId`
            );

            if (!isNonEmptyString(report["recordId"])) {

                addError(
                    "INVALID_RECORD_ID",
                    `${item.path}.recordId`,
                    "Expected a source record identifier."
                );
            }

            if (typeof report["raw"] !== "string") {

                addError(
                    "INVALID_RAW_DATA",
                    `${item.path}.raw`,
                    "Expected original source text."
                );
            }

            for (const entry of records(
                report["entries"],
                `${item.path}.entries`
            )) {

                const record = entry.record;

                if (
                    record["kind"] !== "decay" &&
                    record["kind"] !== "abundance"
                ) {
                    addError(
                        "INVALID_REPORT_ENTRY_KIND",
                        `${entry.path}.kind`,
                        "Unsupported report entry kind."
                    );
                }

                if (
                    ![
                        "reported",
                        "unknown-intensity",
                        "possible",
                        "review"
                    ].some(
                        status => status === record["status"]
                    )
                ) {
                    addError(
                        "INVALID_DECAY_STATUS",
                        `${entry.path}.status`,
                        "Unsupported decay status."
                    );
                }

                if (record["mode"] !== undefined) {

                    checkDecayMode(
                        record["mode"],
                        `${entry.path}.mode`
                    );
                }

                for (const field of ["sourceMode", "raw"]) {

                    if (typeof record[field] !== "string") {

                        addError(
                            "INVALID_REPORT_FIELD",
                            `${entry.path}.${field}`,
                            "Expected a string."
                        );
                    }
                }

                if (record["intensity"] !== undefined) {

                    checkMeasurement(
                        record["intensity"],
                        `${entry.path}.intensity`,
                        value => value >= 0 && value <= 1
                    );

                } else if (record["status"] === "reported") {

                    addError(
                        "MISSING_REPORTED_INTENSITY",
                        `${entry.path}.intensity`,
                        "Reported intensity is missing."
                    );
                }
            }
        }
    }

    // Validate alternative measurements
    function checkComparisons(
        value: unknown,
        path: string
    ): void {

        if (!isRecord(value)) {

            addError(
                "INVALID_COMPARISONS",
                path,
                "Expected a comparison object."
            );

            return;
        }

        for (const field of [
            "excitationEnergyKeV",
            "halfLifeSeconds"
        ]) {

            const comparison = value[field];

            if (comparison === undefined) {
                continue;
            }

            const fieldPath = `${path}.${field}`;

            if (!isRecord(comparison)) {

                addError(
                    "INVALID_COMPARISON",
                    fieldPath,
                    "Expected a comparison object."
                );

                continue;
            }

            if (
                ![
                    "missing",
                    "single-source",
                    "same-value",
                    "different-value",
                    "different-meaning"
                ].some(
                    status => status === comparison["status"]
                )
            ) {
                addError(
                    "INVALID_COMPARISON_STATUS",
                    `${fieldPath}.status`,
                    "Unsupported comparison status."
                );
            }

            if (
                ![
                    "missing",
                    "only-available",
                    "preferred-source",
                    "unqualified-value"
                ].some(
                    reason =>
                        reason === comparison["selectionReason"]
                )
            ) {
                addError(
                    "INVALID_SELECTION_REASON",
                    `${fieldPath}.selectionReason`,
                    "Unsupported selection reason."
                );
            }

            if (
                typeof comparison["requiresReview"] !==
                "boolean"
            ) {
                addError(
                    "INVALID_REVIEW_FLAG",
                    `${fieldPath}.requiresReview`,
                    "Expected a boolean value."
                );
            }

            for (const alternative of records(
                comparison["alternatives"],
                `${fieldPath}.alternatives`
            )) {

                checkMeasurement(
                    alternative.record,
                    alternative.path,
                    field === "halfLifeSeconds"
                        ? value => value > 0
                        : value => value >= 0
                );
            }
        }
    }

    // Validate properties shared by nuclides and levels
    function checkNuclearProperties(
        record: Record<string, unknown>,
        path: string
    ): void {

        for (const field of MEASUREMENT_FIELDS) {

            const measurement = record[field];

            if (measurement === undefined) {
                continue;
            }

            if (
                field === "halfLifeSeconds" ||
                field === "atomicMassU"
            ) {

                checkMeasurement(
                    measurement,
                    `${path}.${field}`,
                    value => value > 0
                );

            } else if (field === "excitationEnergyKeV") {

                checkMeasurement(
                    measurement,
                    `${path}.${field}`,
                    value => value >= 0
                );

            } else {

                checkMeasurement(
                    measurement,
                    `${path}.${field}`
                );
            }
        }

        const stability = record["stability"];

        if (
            stability !== undefined &&
            stability !== "stable" &&
            stability !== "radioactive"
        ) {
            addError(
                "INVALID_STABILITY",
                `${path}.stability`,
                "Unsupported stability status."
            );
        }

        const coverage = record["decayCoverage"];

        if (
            coverage !== undefined &&
            coverage !== "complete" &&
            coverage !== "partial" &&
            coverage !== "unknown"
        ) {
            addError(
                "INVALID_DECAY_COVERAGE",
                `${path}.decayCoverage`,
                "Unsupported decay coverage."
            );
        }

        if (record["decays"] !== undefined) {

            checkDecays(
                record["decays"],
                `${path}.decays`
            );
        }

        if (record["decayReports"] !== undefined) {

            checkDecayReports(
                record["decayReports"],
                `${path}.decayReports`
            );
        }

        if (record["measurementComparisons"] !== undefined) {

            checkComparisons(
                record["measurementComparisons"],
                `${path}.measurementComparisons`
            );
        }

        const qValues = record["qValues"];

        if (qValues !== undefined) {

            if (!isRecord(qValues)) {

                addError(
                    "INVALID_Q_VALUES",
                    `${path}.qValues`,
                    "Expected a Q-value object."
                );

            } else {

                for (const field of Q_VALUE_FIELDS) {

                    if (qValues[field] !== undefined) {

                        checkMeasurement(
                            qValues[field],
                            `${path}.qValues.${field}`
                        );
                    }
                }
            }
        }

        if (record["sources"] !== undefined) {

            for (const item of records(
                record["sources"],
                `${path}.sources`
            )) {

                checkSource(
                    item.record["sourceId"],
                    `${item.path}.sourceId`
                );

                const group = item.record["fieldGroup"];

                if (
                    group !== "ground_states" &&
                    group !== "levels" &&
                    group !== "states"
                ) {
                    addError(
                        "INVALID_SOURCE_FIELD_GROUP",
                        `${item.path}.fieldGroup`,
                        "Unsupported source field group."
                    );
                }
            }
        }
    }

    // Validate the dataset root
    if (!isRecord(data)) {

        addError(
            "INVALID_ROOT",
            "$",
            "Expected a nuclear dataset object."
        );

        return createValidationResult(issues);
    }

    if (data["schemaVersion"] !== 1) {

        addError(
            "UNSUPPORTED_SCHEMA_VERSION",
            "schemaVersion",
            "Expected schema version 1."
        );
    }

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

    // Register data sources
    for (const item of records(
        data["sources"],
        "sources",
        true
    )) {

        const id = item.record["id"];

        if (!isNonEmptyString(id)) {

            addError(
                "INVALID_SOURCE_ID",
                `${item.path}.id`,
                "Expected a source identifier."
            );

        } else if (sourceIds.has(id)) {

            addError(
                "DUPLICATE_SOURCE",
                `${item.path}.id`,
                `Duplicate source: ${id}`
            );

        } else {

            sourceIds.add(id);
        }

        for (const field of ["name", "url"]) {

            if (!isNonEmptyString(item.record[field])) {

                addError(
                    "INVALID_SOURCE_FIELD",
                    `${item.path}.${field}`,
                    "Expected a non-empty string."
                );
            }
        }
    }

    // Register chemical elements
    for (const item of records(
        data["elements"],
        "elements",
        true
    )) {

        const z = item.record["atomicNumber"];

        if (!isPositiveInteger(z)) {

            addError(
                "INVALID_ATOMIC_NUMBER",
                `${item.path}.atomicNumber`,
                "Expected a positive integer."
            );

        } else if (elementNumbers.has(z)) {

            addError(
                "DUPLICATE_ELEMENT",
                item.path,
                `Duplicate element Z=${z}.`
            );

        } else {

            elementNumbers.add(z);
        }

        const symbol = item.record["symbol"];

        if (
            typeof symbol !== "string" ||
            !/^[A-Z][a-z]{0,2}$/.test(symbol)
        ) {
            addError(
                "INVALID_SYMBOL",
                `${item.path}.symbol`,
                "Invalid element symbol."
            );
        }

        if (!isNonEmptyString(item.record["name"])) {

            addError(
                "INVALID_ELEMENT_NAME",
                `${item.path}.name`,
                "Expected an element name."
            );
        }
    }

    // Validate nuclear states
    for (const item of records(
        data["nuclides"],
        "nuclides",
        true
    )) {

        const record = item.record;

        const identityValid = checkIdentity(
            record,
            item.path
        );

        const stateIndex = record["stateIndex"];

        if (!isNonNegativeInteger(stateIndex)) {

            addError(
                "INVALID_STATE_INDEX",
                `${item.path}.stateIndex`,
                "Expected a non-negative integer."
            );

        } else if (identityValid) {

            const key =
                `${record["atomicNumber"]}:` +
                `${record["massNumber"]}:` +
                `${stateIndex}`;

            if (stateKeys.has(key)) {

                addError(
                    "DUPLICATE_NUCLIDE",
                    item.path,
                    `Duplicate nuclear state: ${key}`
                );
            }

            stateKeys.add(key);
        }

        if (
            record["levelIndex"] !== undefined &&
            !isNonNegativeInteger(record["levelIndex"])
        ) {
            addError(
                "INVALID_LEVEL_INDEX",
                `${item.path}.levelIndex`,
                "Expected a non-negative integer."
            );
        }

        checkNuclearProperties(record, item.path);
    }

    // Validate energy levels
    for (const item of records(
        data["energyLevels"],
        "energyLevels"
    )) {

        const record = item.record;

        const identityValid = checkIdentity(
            record,
            item.path
        );

        const levelIndex = record["levelIndex"];

        if (!isNonNegativeInteger(levelIndex)) {

            addError(
                "INVALID_LEVEL_INDEX",
                `${item.path}.levelIndex`,
                "Expected a non-negative integer."
            );

        } else if (identityValid) {

            const key =
                `${record["atomicNumber"]}:` +
                `${record["massNumber"]}:` +
                `${levelIndex}`;

            if (levelKeys.has(key)) {

                addError(
                    "DUPLICATE_ENERGY_LEVEL",
                    item.path,
                    `Duplicate energy level: ${key}`
                );
            }

            levelKeys.add(key);
        }

        if (
            record["stateIndex"] !== undefined &&
            !isNonNegativeInteger(record["stateIndex"])
        ) {
            addError(
                "INVALID_STATE_INDEX",
                `${item.path}.stateIndex`,
                "Expected a non-negative integer."
            );
        }

        checkNuclearProperties(record, item.path);
    }

    return createValidationResult(issues);
}