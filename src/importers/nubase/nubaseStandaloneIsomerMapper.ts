import type {
    Nuclide
} from "../../types/nuclide.js";

import type {
    NubaseState
} from "./nubaseParser.js";

import type {
    IsomerMeasurementMergeResult,
    MeasurementIntegrationIssue
} from "../isomerMeasurementMerger.js";

import {
    mapNubaseExcitationEnergy,
    mapNubaseHalfLife,
    createNubaseMeasurementSource
} from "./nubaseMeasurementMapper.js";

import {
    mapNubaseDecays
} from "./nubaseDecayMapper.js";

import {
    NUBASE_VERSION
} from "./nubaseClient.js";

export function mapNubaseStandaloneIsomer(
    state: NubaseState
): IsomerMeasurementMergeResult {

    // Validate nuclear state
    if (
        state.classification !== "isomer" ||
        !Number.isInteger(state.sourceStateCode) ||
        state.sourceStateCode <= 0
    ) {
        throw new Error(
            "Expected a NUBASE isomer."
        );
    }

    const sourceId = `nubase-${NUBASE_VERSION}`;

    const issues: MeasurementIntegrationIssue[] = [];

    // Create an independent nuclide record
    const nuclide: Nuclide = {
        atomicNumber: state.atomicNumber,
        massNumber: state.massNumber,
        stateIndex: state.sourceStateCode,

        decayCoverage: "unknown",

        sources: [
            {
                sourceId,
                fieldGroup: "states",
                recordId: state.designation,
                version: NUBASE_VERSION
            }
        ]
    };

    // Map excitation energy
    const energy = mapNubaseExcitationEnergy(state);

    if (energy.status === "mapped") {
        nuclide.excitationEnergyKeV =
            energy.measurement;
    } else {
        issues.push({
            field: "excitationEnergyKeV",
            reason: energy.reason ??
                "Missing or unsupported excitation energy.",
            original: energy.original,
            source: createNubaseMeasurementSource(
                state,
                "excitationEnergy"
            )
        });
    }

    // Map half-life
    const halfLife = mapNubaseHalfLife(state);

    if (halfLife.status === "mapped") {
        nuclide.halfLifeSeconds =
            halfLife.measurement;

        if (halfLife.measurement.original !== undefined) {
            nuclide.halfLifeOriginal =
                halfLife.measurement.original;
        }

        if (
            halfLife.measurement.qualifier === undefined &&
            halfLife.measurement.estimated !== true
        ) {
            nuclide.stability = "radioactive";
        }
    } else {
        issues.push({
            field: "halfLifeSeconds",
            reason: halfLife.reason ??
                "Missing or unsupported isomer half-life.",
            original: halfLife.original,
            source: createNubaseMeasurementSource(
                state,
                "halfLife"
            )
        });
    }

    // Preserve original spin and parity notation
    const spinParity = state.spinParityRaw.trim();

    if (spinParity !== "") {
        nuclide.spinParity = spinParity;
    }

    // Preserve the NUBASE decay report
    nuclide.decayReports = [
        {
            sourceId,
            recordId: state.designation,
            version: NUBASE_VERSION,

            raw: state.decayRaw,
            entries: mapNubaseDecays(state)
        }
    ];

    return {
        nuclide,
        issues
    };
}