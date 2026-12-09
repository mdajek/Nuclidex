import type {
    Nuclide
} from "../types/nuclide.js";

import type {
    DecaySourceReport
} from "../types/decayReport.js";

import type {
    NubaseState
} from "./nubase/nubaseParser.js";

import {
    mapNubaseDecays
} from "./nubase/nubaseDecayMapper.js";

import {
    NUBASE_VERSION
} from "./nubase/nubaseClient.js";

export function mergeMatchedIsomerDecays(
    liveChart: Nuclide,
    nubase: NubaseState
): Nuclide {

    // Validate nuclear identity
    if (
        liveChart.atomicNumber !== nubase.atomicNumber ||
        liveChart.massNumber !== nubase.massNumber ||
        liveChart.stateIndex !== nubase.sourceStateCode
    ) {
        throw new Error(
            "Nuclear state identity does not match."
        );
    }

    // Only confirmed, matched isomers
    if (
        nubase.classification !== "isomer" ||
        liveChart.stateIndex <= 0 ||
        liveChart.levelIndex === undefined ||
        liveChart.levelIndex <= 0
    ) {
        throw new Error(
            "Expected a matched nuclear isomer."
        );
    }

    // Create a complete NUBASE decay report
    const report: DecaySourceReport = {
        sourceId: `nubase-${NUBASE_VERSION}`,
        recordId: nubase.designation,
        version: NUBASE_VERSION,

        raw: nubase.decayRaw,
        entries: mapNubaseDecays(nubase)
    };

    // Preserve existing reports without duplicates
    const existingReports =
        (liveChart.decayReports ?? []).filter(
            existing =>
                !(
                    existing.sourceId === report.sourceId &&
                    existing.recordId === report.recordId
                )
        );

    // Preserve the main decay set
    return {
        ...liveChart,

        decayReports: [
            ...existingReports,
            report
        ]
    };
}