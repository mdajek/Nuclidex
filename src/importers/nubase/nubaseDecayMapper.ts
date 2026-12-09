import type { DecayMode } from "../../types/decay.js";
import type { Measurement } from "../../types/measurement.js";
import type { NubaseState } from "./nubaseParser.js";

import {
    mapMeasurement
} from "../livechart/liveChartMeasurementMapper.js";

import {
    createNubaseMeasurementSource
} from "./nubaseMeasurementMapper.js";

const NUBASE_DECAY_MODES = new Map<string, DecayMode>([
    ["A", "alpha"],
    ["B-", "beta-minus"],
    ["B+", "electron-capture-beta-plus"],
    ["EC", "electron-capture"],
    ["2B-", "double-beta-minus"],
    ["2B+", "double-beta-plus-family"],
    ["2EC", "double-electron-capture"],
    ["P", "proton-emission"],
    ["N", "neutron-emission"],
    ["2P", "two-proton-emission"],
    ["2N", "two-neutron-emission"],
    ["B-N", "beta-delayed-neutron"],
    ["B-2N", "beta-delayed-two-neutrons"],
    ["B+P", "beta-delayed-proton"],
    ["IT", "isomeric-transition"],
    ["SF", "spontaneous-fission"]
]);

export type NubaseDecayStatus =
    | "reported"
    | "unknown-intensity"
    | "possible"
    | "review";

export interface NubaseDecayEntry {
    kind: "decay" | "abundance";
    sourceMode: string;
    mode?: DecayMode;
    status: NubaseDecayStatus;
    intensity?: Measurement;
    raw: string;
    reason?: string;
}

export function mapNubaseDecayEntry(
    raw: string
): NubaseDecayEntry {
    const text = raw.trim();

    const parts =
        /^([^\s=<>~?]+)\s*(.*)$/.exec(text);

    if (parts === null) {
        return {
            kind: "decay",
            sourceMode: "",
            status: "review",
            raw,
            reason: "Invalid decay entry."
        };
    }

    const sourceMode = parts[1]!;
    const content = parts[2]!.trim();

    const normalizedMode = sourceMode.toUpperCase();

    const entry: NubaseDecayEntry = {
        kind: normalizedMode === "IS"
            ? "abundance"
            : "decay",
        sourceMode,
        status: "review",
        raw
    };

    if (entry.kind === "decay") {
        entry.mode =
            NUBASE_DECAY_MODES.get(normalizedMode)
            ?? "unknown";

        if (entry.mode === "unknown") {
            entry.reason = "Unsupported decay mode.";
            return entry;
        }
    }

    // Possible decay mode
    if (content === "?") {
        entry.status = "possible";
        return entry;
    }

    // Reported decay without a known intensity
    if (content === "=?") {
        entry.status = "unknown-intensity";
        return entry;
    }

    const measurementPattern =
        /^(>=|<=|=|>|<|~)\s*(\d+(?:\.\d*)?(?:[eE][+-]?\d+)?)(#)?(?:\s+(\d+|\+\d+-\d+)(#)?)?$/;

    const match = measurementPattern.exec(content);

    if (match === null) {
        entry.reason = "Unsupported intensity notation.";
        return entry;
    }

    const rawValue = match[2]!;
    const rawUncertainty = match[4];

    const percentage = Number(rawValue);

    if (
        !Number.isFinite(percentage) ||
        percentage < 0 ||
        percentage > 100
    ) {
        entry.reason = "Invalid intensity.";
        return entry;
    }

    try {
        const intensity = mapMeasurement({
            value: rawValue,
            uncertainty: rawUncertainty,
            qualifier: match[1],
            unit: "%",
            scale: 0.01,
            uncertaintyNotation: "ensdf",
            fieldName: "NUBASE decay intensity"
        });

        if (intensity === undefined) {
            entry.reason = "Missing intensity.";
            return entry;
        }

        if (match[3] === "#" || match[5] === "#") {
            intensity.estimated = true;
        }

        entry.intensity = intensity;
        entry.status = "reported";

        return entry;

    } catch (error) {
        entry.reason = error instanceof Error
            ? error.message
            : String(error);

        return entry;
    }
}

export function mapNubaseDecays(
    state: NubaseState
): NubaseDecayEntry[] {
    const entries = state.decayRaw
        .split(";")
        .map(part => part.trim())
        .filter(part => part !== "")
        .map(mapNubaseDecayEntry);

    for (const [index, entry] of entries.entries()) {
        if (entry.intensity !== undefined) {
            entry.intensity.source =
                createNubaseMeasurementSource(
                    state,
                    `decayRaw[${index}]`
                );
        }
    }

    return entries;
}
