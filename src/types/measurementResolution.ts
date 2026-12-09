import type {
    Measurement
} from "./measurement.js";

export type MeasurementResolutionStatus =
    | "missing"
    | "single-source"
    | "same-value"
    | "different-value"
    | "different-meaning";

export type MeasurementSelectionReason =
    | "missing"
    | "only-available"
    | "preferred-source"
    | "unqualified-value";

export interface MeasurementComparison {
    status: MeasurementResolutionStatus;
    selectionReason: MeasurementSelectionReason;

    alternatives: Measurement[];

    requiresReview: boolean;
}

export interface MeasurementResolution
    extends MeasurementComparison {

    primary?: Measurement;
}

export interface NuclideMeasurementComparisons {
    excitationEnergyKeV?: MeasurementComparison;
    halfLifeSeconds?: MeasurementComparison;
}