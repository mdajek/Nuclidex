import type { Decay } from "../types/decay.js";
import type { Nuclide } from "../types/nuclide.js";

import {
    formatDecayModes
} from "../utils/formatDecayModes.js";

import {
    formatBranchingRatio
} from "../utils/formatBranchingRatio.js";

// Format the decay arrow label

export function formatDecayArrowLabel(
    parent: Nuclide,
    decay: Decay
): string {

    const symbol = formatDecayModes({
        ...parent,
        decays: [decay]
    });

    const branchingRatio =
        formatBranchingRatio(
            parent,
            decay
        );

    return `${symbol} | ${branchingRatio}`;
}