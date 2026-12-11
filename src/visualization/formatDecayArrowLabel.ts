import type { Decay } from "../types/decay.js";
import type { Nuclide } from "../types/nuclide.js";

import { formatDecayModes } from "../utils/formatDecayModes.js";
import { formatMeasurement } from "../utils/formatMeasurement.js";

export function formatDecayArrowLabel(
    parent: Nuclide,
    decay: Decay
): string {

    const symbol = formatDecayModes({
        ...parent,
        decays: [decay]
    });

    const branchingRatio = formatMeasurement(
        decay.branchingRatio,
        "%",
        100
    );

    return `${symbol} | ${branchingRatio}`;
}