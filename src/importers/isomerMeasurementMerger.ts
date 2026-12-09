import type {
    Nuclide
} from "../types/nuclide.js";

import type {
    MeasurementSource,
    MeasurementProvenance
} from "../types/measurement.js";

import type {
    NubaseState
} from "./nubase/nubaseParser.js";

import {
    mapNubaseExcitationEnergy,
    mapNubaseHalfLife,
    createNubaseMeasurementSource
} from "./nubase/nubaseMeasurementMapper.js";

import {
    resolveMeasurements
} from "./measurementResolver.js";

export interface MeasurementIntegrationIssue {
    field: "excitationEnergyKeV" | "halfLifeSeconds";
    reason: string;
    original: MeasurementSource;
    source: MeasurementProvenance;
}

export interface IsomerMeasurementMergeResult {
    nuclide: Nuclide;
    issues: MeasurementIntegrationIssue[];
}

export function mergeMatchedIsomerMeasurements(
    liveChart: Nuclide,
    nubase: NubaseState
): IsomerMeasurementMergeResult {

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

    // Do not compare relative and absolute energies
    if (
        liveChart.relativeEnergyKeV !== undefined ||
        (
            liveChart.energyShift !== undefined &&
            liveChart.energyShift !== ""
        )
    ) {
        throw new Error(
            "Cannot merge shifted excitation energies."
        );
    }

    const issues: MeasurementIntegrationIssue[] = [];

    // Map NUBASE measurements
    const nubaseEnergy =
        mapNubaseExcitationEnergy(nubase);

    const nubaseHalfLife =
        mapNubaseHalfLife(nubase);

    // Preserve unsupported energy measurements
    if (nubaseEnergy.status === "review") {
        issues.push({
            field: "excitationEnergyKeV",
            reason: nubaseEnergy.reason ??
                "Energy requires review.",
            original: nubaseEnergy.original,
            source: createNubaseMeasurementSource(
                nubase,
                "excitationEnergy"
            )
        });
    }

    // Preserve unsupported or unexpected half-life data
    if (
        nubaseHalfLife.status === "review" ||
        nubaseHalfLife.status === "stable"
    ) {
        issues.push({
            field: "halfLifeSeconds",
            reason: nubaseHalfLife.reason ??
                "Unexpected isomer half-life status.",
            original: nubaseHalfLife.original,
            source: createNubaseMeasurementSource(
                nubase,
                "halfLife"
            )
        });
    }

    // Prefer LiveChart excitation energy
    const energyResolution = resolveMeasurements(
        liveChart.excitationEnergyKeV,
        nubaseEnergy.status === "mapped"
            ? nubaseEnergy.measurement
            : undefined
    );

    // Prefer NUBASE half-life
    const halfLifeResolution = resolveMeasurements(
        nubaseHalfLife.status === "mapped"
            ? nubaseHalfLife.measurement
            : undefined,
        liveChart.halfLifeSeconds
    );

    // Separate primary measurements from comparisons
    const {
        primary: energy,
        ...energyComparison
    } = energyResolution;

    const {
        primary: halfLife,
        ...halfLifeComparison
    } = halfLifeResolution;

    // Create a new nuclide without modifying the input
    const nuclide: Nuclide = {
        ...liveChart,

        measurementComparisons: {
            ...liveChart.measurementComparisons,
            excitationEnergyKeV: energyComparison,
            halfLifeSeconds: halfLifeComparison
        }
    };

    // Store primary excitation energy
    if (energy !== undefined) {
        nuclide.excitationEnergyKeV = energy;
    }

    // Store primary half-life
    if (halfLife !== undefined) {
        nuclide.halfLifeSeconds = halfLife;

        // Update the original representation
        // if the selected measurement has changed
        if (halfLife !== liveChart.halfLifeSeconds) {
            if (halfLife.original !== undefined) {
                nuclide.halfLifeOriginal =
                    halfLife.original;
            } else {
                delete nuclide.halfLifeOriginal;
            }
        }
    }

    return {
        nuclide,
        issues
    };
}