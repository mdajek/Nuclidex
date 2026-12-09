import type {
    Measurement,
    MeasurementQualifier,
    MeasurementSource,
    MeasurementProvenance
} from "../../types/measurement.js";

import type { NubaseState } from "./nubaseParser.js";

import { NUBASE_VERSION } from "./nubaseClient.js";

const SECONDS_PER_YEAR = 31556926;

const TIME_UNITS = new Map<string, number>([
    ["ys", 1e-24],
    ["zs", 1e-21],
    ["as", 1e-18],
    ["fs", 1e-15],
    ["ps", 1e-12],
    ["ns", 1e-9],
    ["us", 1e-6],
    ["ms", 1e-3],
    ["s", 1],
    ["m", 60],
    ["h", 3600],
    ["d", 86400],
    ["y", SECONDS_PER_YEAR],
    ["ky", 1e3 * SECONDS_PER_YEAR],
    ["My", 1e6 * SECONDS_PER_YEAR],
    ["Gy", 1e9 * SECONDS_PER_YEAR],
    ["Ty", 1e12 * SECONDS_PER_YEAR],
    ["Py", 1e15 * SECONDS_PER_YEAR],
    ["Ey", 1e18 * SECONDS_PER_YEAR],
    ["Zy", 1e21 * SECONDS_PER_YEAR],
    ["Yy", 1e24 * SECONDS_PER_YEAR]
]);

const QUALIFIERS = new Map<string, MeasurementQualifier>([
    [">", "greater-than"],
    ["<", "less-than"],
    [">=", "greater-than-or-equal"],
    ["<=", "less-than-or-equal"],
    ["~", "approximate"]
]);

const VALUE_PATTERN =
    /^(>=|<=|>|<|~)?\s*(\d+(?:\.\d*)?|\.\d+)(#)?$/;

export type NubaseMeasurementResult =
    | {
        status: "mapped";
        measurement: Measurement;
    }
    | {
        status: "missing" | "stable" | "review";
        original: MeasurementSource;
        reason?: string;
    };

export function createNubaseMeasurementSource(
    state: NubaseState,
    field: string
): MeasurementProvenance {
    return {
        sourceId: `nubase-${NUBASE_VERSION}`,
        recordId: state.designation,
        field,
        fieldGroup: "states",
        version: NUBASE_VERSION
    };
}

export function mapNubaseMeasurement(
    rawValue: string,
    rawUncertainty: string,
    unit: string,
    kind: "energy" | "half-life",
    source?: MeasurementProvenance
): NubaseMeasurementResult {
    const valueText = rawValue.trim();
    const uncertaintyText = rawUncertainty.trim();

    const original: MeasurementSource = {
        value: rawValue,
        uncertainty: rawUncertainty,
        unit
    };

    if (valueText === "" && uncertaintyText === "") {
        return {
            status: "missing",
            original
        };
    }

    if (
        kind === "half-life" &&
        valueText.toLowerCase() === "stbl" &&
        uncertaintyText === ""
    ) {
        return {
            status: "stable",
            original
        };
    }

    const scale = kind === "energy"
        ? (unit === "keV" ? 1 : undefined)
        : TIME_UNITS.get(unit);

    if (scale === undefined) {
        return {
            status: "review",
            original,
            reason: "Unknown measurement unit."
        };
    }

    const match = VALUE_PATTERN.exec(valueText);

    if (match === null) {
        return {
            status: "review",
            original,
            reason: "Unsupported measurement value."
        };
    }

    const value = Number(match[2]) * scale;

    if (
        !Number.isFinite(value) ||
        (kind === "half-life" && value <= 0)
    ) {
        return {
            status: "review",
            original,
            reason: "Invalid numeric value."
        };
    }

    const measurement: Measurement = {
        value,
        original
    };

    if (source !== undefined) {
        measurement.source = source;
    }

    const qualifier = QUALIFIERS.get(match[1] ?? "");

    if (qualifier !== undefined) {
        measurement.qualifier = qualifier;
        original.qualifier = match[1]!;
    }

    if (match[3] === "#") {
        measurement.estimated = true;
    }

    if (uncertaintyText !== "") {
        const uncertaintyMatch =
            /^(\d+(?:\.\d*)?|\.\d+)(#)?$/
                .exec(uncertaintyText);

        if (uncertaintyMatch === null) {
            return {
                status: "review",
                original,
                reason: "Unsupported uncertainty notation."
            };
        }

        const uncertainty =
            Number(uncertaintyMatch[1]) * scale;

        if (!Number.isFinite(uncertainty)) {
            return {
                status: "review",
                original,
                reason: "Invalid uncertainty."
            };
        }

        measurement.uncertainty = {
            kind: "symmetric",
            value: uncertainty
        };

        if (uncertaintyMatch[2] === "#") {
            measurement.estimated = true;
        }
    }

    return {
        status: "mapped",
        measurement
    };
}

export function mapNubaseExcitationEnergy(
    state: NubaseState
): NubaseMeasurementResult {
    return mapNubaseMeasurement(
        state.excitationEnergyRaw,
        state.excitationUncertaintyRaw,
        "keV",
        "energy",
        createNubaseMeasurementSource(
            state,
            "excitationEnergy"
        )
    );
}

export function mapNubaseHalfLife(
    state: NubaseState
): NubaseMeasurementResult {
    return mapNubaseMeasurement(
        state.halfLifeRaw,
        state.halfLifeUncertaintyRaw,
        state.halfLifeUnit,
        "half-life",
        createNubaseMeasurementSource(
            state,
            "halfLife"
        )
    );
}
