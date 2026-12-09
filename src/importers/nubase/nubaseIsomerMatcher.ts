import type { NubaseState } from "./nubaseParser.js";
import type { EnergyLevel } from "../../types/energyLevel.js";
import type { Measurement } from "../../types/measurement.js";

const MIN_TOLERANCE_KEV = 0.1;
const MAX_TOLERANCE_KEV = 5;
const UNCERTAINTY_FACTOR = 3;

export interface IsomerCandidate {
    level: EnergyLevel;
    energyDifferenceKeV: number;
    toleranceKeV: number;
}

export type IsomerMatchStatus =
    | "candidate"
    | "ambiguous"
    | "unmatched"
    | "review";

export interface IsomerMatch {
    state: NubaseState;
    status: IsomerMatchStatus;
    candidates: IsomerCandidate[];
}

function parseEnergy(raw: string): number | undefined {
    const normalized = raw.trim();

    if (!/^\d+(?:\.\d+)?$/.test(normalized)) {
        return undefined;
    }

    const value = Number(normalized);

    return Number.isFinite(value)
        ? value
        : undefined;
}

function getUncertainty(
    measurement: Measurement
): number {
    const uncertainty = measurement.uncertainty;

    if (uncertainty === undefined) {
        return 0;
    }

    if (uncertainty.kind === "symmetric") {
        return uncertainty.value;
    }

    return Math.max(
        uncertainty.plus,
        uncertainty.minus
    );
}

export function matchNubaseIsomer(
    state: NubaseState,
    levels: readonly EnergyLevel[]
): IsomerMatch {
    const candidates: IsomerCandidate[] = [];

    const nubaseEnergy = parseEnergy(
        state.excitationEnergyRaw
    );

    const nubaseUncertainty = parseEnergy(
        state.excitationUncertaintyRaw
    );

    // Check source classification and energy
    if (
        state.classification !== "isomer" ||
        state.orderingFlags !== "" ||
        nubaseEnergy === undefined ||
        nubaseEnergy <= 0 ||
        (
            state.excitationUncertaintyRaw !== "" &&
            nubaseUncertainty === undefined
        )
    ) {
        return {
            state,
            status: "review",
            candidates
        };
    }

    // Find matching energy levels
    for (const level of levels) {
        if (
            level.atomicNumber !== state.atomicNumber ||
            level.massNumber !== state.massNumber ||
            level.levelIndex === 0 ||
            level.energyShift
        ) {
            continue;
        }

        const energy = level.excitationEnergyKeV;

        if (
            energy === undefined ||
            energy.qualifier !== undefined
        ) {
            continue;
        }

        const combinedUncertainty = Math.hypot(
            getUncertainty(energy),
            nubaseUncertainty ?? 0
        );

        const toleranceKeV = Math.min(
            MAX_TOLERANCE_KEV,
            Math.max(
                MIN_TOLERANCE_KEV,
                UNCERTAINTY_FACTOR * combinedUncertainty
            )
        );

        const energyDifferenceKeV = Math.abs(
            energy.value - nubaseEnergy
        );

        if (energyDifferenceKeV <= toleranceKeV) {
            candidates.push({
                level,
                energyDifferenceKeV,
                toleranceKeV
            });
        }
    }

    candidates.sort(
        (a, b) =>
            a.energyDifferenceKeV -
            b.energyDifferenceKeV
    );

    let status: IsomerMatchStatus;

    if (candidates.length === 0) {
        status = "unmatched";
    } else if (candidates.length === 1) {
        status = "candidate";
    } else {
        status = "ambiguous";
    }

    return {
        state,
        status,
        candidates
    };
}