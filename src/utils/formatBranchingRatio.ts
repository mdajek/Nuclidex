import type { Decay } from "../types/decay.js";
import type { Nuclide } from "../types/nuclide.js";

import {
    formatMeasurement
} from "./formatMeasurement.js";

// Identify unconfirmed decay data

export function isUnconfirmedDecay(
    parent: Nuclide,
    decay: Decay
): boolean {

    const ratio = decay.branchingRatio;

    const halfLifeQualifier =
        parent.halfLifeSeconds?.qualifier;

    return (
        ratio !== undefined &&
        ratio.value === 0 &&
        ratio.uncertainty === undefined &&
        ratio.qualifier === undefined &&
        ratio.estimated !== true &&
        ratio.source?.sourceId === "iaea-livechart" &&
        parent.decayCoverage !== "complete" &&
        (parent.decays?.length ?? 0) === 1 &&
        (
            halfLifeQualifier === "greater-than" ||
            halfLifeQualifier === "greater-than-or-equal"
        )
    );
}

// Format a reported branching ratio

export function formatBranchingRatio(
    parent: Nuclide,
    decay: Decay
): string {

    if (isUnconfirmedDecay(parent, decay)) {
        return "Unconfirmed";
    }

    return formatMeasurement(
        decay.branchingRatio,
        "%",
        100
    );
}