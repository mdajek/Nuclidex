export type MeasurementQualifier =
    | "approximate"
    | "greater-than"
    | "less-than"
    | "greater-than-or-equal"
    | "less-than-or-equal";

export type MeasurementUncertainty =
    | {
        kind: "symmetric";
        value: number;
    }
    | {
        kind: "asymmetric";
        plus: number;
        minus: number;
    };

export interface MeasurementSource {
    value: string;
    uncertainty?: string;
    unit?: string;
    qualifier?: string;
}

export interface MeasurementProvenance {
    sourceId: string;
    recordId: string;
    field: string;

    fieldGroup?: "ground_states" | "levels" | "states";

    version?: string;
    extractionDate?: string;
    ensdfPublicationCutoff?: string;
    ensdfAuthors?: string;
}

export interface Measurement {
    value: number;
    uncertainty?: MeasurementUncertainty;
    qualifier?: MeasurementQualifier;
    estimated?: boolean;
    original?: MeasurementSource;
    source?: MeasurementProvenance;
}