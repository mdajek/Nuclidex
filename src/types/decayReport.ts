import type {
    DecayMode
} from "./decay.js";

import type {
    Measurement
} from "./measurement.js";

export type ReportedDecayStatus =
    | "reported"
    | "unknown-intensity"
    | "possible"
    | "review";

export interface ReportedDecayEntry {
    kind: "decay" | "abundance";
    sourceMode: string;
    mode?: DecayMode;
    status: ReportedDecayStatus;
    intensity?: Measurement;
    raw: string;
    reason?: string;
}

export interface DecaySourceReport {
    sourceId: string;
    recordId: string;
    version?: string;

    raw: string;
    entries: ReportedDecayEntry[];
}