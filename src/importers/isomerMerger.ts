import type {
    Nuclide
} from "../types/nuclide.js";

import type {
    NubaseState
} from "./nubase/nubaseParser.js";

import type {
    IsomerMeasurementMergeResult
} from "./isomerMeasurementMerger.js";

import {
    mergeMatchedIsomerMeasurements
} from "./isomerMeasurementMerger.js";

import {
    mergeMatchedIsomerDecays
} from "./isomerDecayMerger.js";

export function mergeMatchedIsomer(
    liveChart: Nuclide,
    nubase: NubaseState
): IsomerMeasurementMergeResult {

    // Integrate nuclear measurements
    const measurementResult =
        mergeMatchedIsomerMeasurements(
            liveChart,
            nubase
        );

    // Integrate decay reports
    const nuclide =
        mergeMatchedIsomerDecays(
            measurementResult.nuclide,
            nubase
        );

    return {
        nuclide,
        issues: measurementResult.issues
    };
}