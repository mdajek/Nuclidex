import type {
    Measurement,
    MeasurementQualifier,
    MeasurementUncertainty
} from "../../types/measurement.js";

import {
    parseOptionalNumber,
    parseRequiredNumber
} from "./liveChartValueParser.js";

export interface MeasurementInput {
    value?: string | undefined;
    uncertainty?: string | undefined;
    unit?: string | undefined;
    qualifier?: string | undefined;
    uncertaintyNotation?: "absolute" | "ensdf";
    scale?: number;
    fieldName: string;
}

function parseQualifier(
    raw: string | undefined
): MeasurementQualifier | undefined {
    switch (raw?.trim().toUpperCase()) {
        case undefined:
        case "":
        case "=":
        case "EQ":
            return undefined;

        case "AP":
        case "~":
        case "≈":
            return "approximate";

        case "GT":
        case ">":
            return "greater-than";

        case "LT":
        case "<":
            return "less-than";

        case "GE":
        case ">=":
        case "≥":
            return "greater-than-or-equal";

        case "LE":
        case "<=":
        case "≤":
            return "less-than-or-equal";

        default:
            throw new Error(
                `Unknown measurement qualifier: "${raw}"`
            );
    }
}

function getEnsdfScale(rawValue: string): number {
    const [mantissa = "", exponent = "0"] =
        rawValue.trim().toLowerCase().split("e");

    const decimalPlaces =
        mantissa.split(".")[1]?.length ?? 0;

    return 10 ** (Number(exponent) - decimalPlaces);
}

function parseUncertainty(
    input: MeasurementInput
): MeasurementUncertainty | undefined {
    const raw = input.uncertainty?.trim();

    if (raw === undefined || raw === "") {
        return undefined;
    }

    const scale = input.scale ?? 1;

    const ensdf = input.uncertaintyNotation === "ensdf";

    const factor = ensdf
        ? getEnsdfScale(input.value ?? "")
        : 1;

    const asymmetric = /^\+(\d+)-(\d+)$/.exec(raw);

    if (ensdf && asymmetric !== null) {
        return {
            kind: "asymmetric",
            plus: parseRequiredNumber(
                asymmetric[1],
                input.fieldName
            ) * factor * scale,
            minus: parseRequiredNumber(
                asymmetric[2],
                input.fieldName
            ) * factor * scale
        };
    }

    if (ensdf && !/^\d+$/.test(raw)) {
        throw new Error(
            `Invalid ENSDF uncertainty: "${raw}"`
        );
    }

    const uncertainty = parseRequiredNumber(
        raw,
        `${input.fieldName} uncertainty`
    );

    if (uncertainty < 0) {
        throw new Error(
            `Negative uncertainty: ${input.fieldName}`
        );
    }

    return {
        kind: "symmetric",
        value: uncertainty * factor * scale
    };
}

export function mapMeasurement(
    input: MeasurementInput
): Measurement | undefined {
    const value = parseOptionalNumber(
        input.value,
        input.fieldName
    );

    if (value === undefined) {
        return undefined;
    }

    const scale = input.scale ?? 1;

    if (!Number.isFinite(scale) || scale <= 0) {
        throw new Error("Invalid measurement scale.");
    }

    const measurement: Measurement = {
        value: value * scale,
        original: {
            value: input.value!
        }
    };

    const uncertainty = parseUncertainty(input);
    const qualifier = parseQualifier(input.qualifier);

    if (uncertainty !== undefined) {
        measurement.uncertainty = uncertainty;
    }

    if (qualifier !== undefined) {
        measurement.qualifier = qualifier;
    }

    if (input.uncertainty !== undefined) {
        measurement.original!.uncertainty = input.uncertainty;
    }

    if (input.unit !== undefined) {
        measurement.original!.unit = input.unit;
    }

    if (input.qualifier !== undefined) {
        measurement.original!.qualifier = input.qualifier;
    }

    return measurement;
}