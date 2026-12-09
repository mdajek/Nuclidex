import type {
    Measurement
} from "../types/measurement.js";

import type {
    MeasurementResolutionStatus,
    MeasurementSelectionReason,
    MeasurementResolution
} from "../types/measurementResolution.js";

export type {
    MeasurementResolutionStatus,
    MeasurementSelectionReason,
    MeasurementResolution
} from "../types/measurementResolution.js";

const RELATIVE_TOLERANCE = 1e-12;

function nearlyEqual(
    a: number,
    b: number
): boolean {
    if (!Number.isFinite(a) || !Number.isFinite(b)) {
        return false;
    }

    return Math.abs(a - b) <=
        Math.max(Math.abs(a), Math.abs(b)) *
        RELATIVE_TOLERANCE;
}

function isUnqualified(
    measurement: Measurement
): boolean {
    return (
        measurement.qualifier === undefined &&
        measurement.estimated !== true
    );
}

function hasSameMeaning(
    a: Measurement,
    b: Measurement
): boolean {
    return (
        a.qualifier === b.qualifier &&
        (a.estimated ?? false) ===
        (b.estimated ?? false)
    );
}

export function resolveMeasurements(
    preferred: Measurement | undefined,
    secondary: Measurement | undefined
): MeasurementResolution {
    // No available measurements
    if (
        preferred === undefined &&
        secondary === undefined
    ) {
        return {
            status: "missing",
            selectionReason: "missing",
            alternatives: [],
            requiresReview: false
        };
    }

    // Only one available measurement
    if (
        preferred === undefined ||
        secondary === undefined
    ) {
        const primary = preferred ?? secondary!;

        return {
            status: "single-source",
            selectionReason: "only-available",
            primary,
            alternatives: [],
            requiresReview: false
        };
    }

    let primary = preferred;
    let alternative = secondary;

    let selectionReason: MeasurementSelectionReason =
        "preferred-source";

    // Prefer an unqualified, non-estimated value
    if (
        !isUnqualified(preferred) &&
        isUnqualified(secondary)
    ) {
        primary = secondary;
        alternative = preferred;

        selectionReason = "unqualified-value";
    }

    let status: MeasurementResolutionStatus;

    if (!hasSameMeaning(primary, alternative)) {
        status = "different-meaning";
    } else if (
        nearlyEqual(primary.value, alternative.value)
    ) {
        status = "same-value";
    } else {
        status = "different-value";
    }

    return {
        status,
        selectionReason,
        primary,
        alternatives: [alternative],
        requiresReview: status !== "same-value"
    };
}