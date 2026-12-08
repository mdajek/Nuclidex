import type { Nuclide } from "../../types/nuclide.js";
import type { LiveChartCsvRow } from "./liveChartCsvParser.js";

import {
    mapMeasurement
} from "./liveChartMeasurementMapper.js";

type HalfLifeData = Pick<
    Nuclide,
    "stability" | "halfLifeSeconds" | "halfLifeOriginal"
>;

export function mapLiveChartHalfLife(
    row: LiveChartCsvRow
): HalfLifeData {
    const result: HalfLifeData = {};

    const originalValue = row.half_life?.trim();

    if (originalValue) {
        result.halfLifeOriginal = {
            value: row.half_life!
        };

        if (row.unc_hl?.trim()) {
            result.halfLifeOriginal.uncertainty = row.unc_hl;
        }

        if (row.unit_hl?.trim()) {
            result.halfLifeOriginal.unit = row.unit_hl;
        }

        if (row.operator_hl?.trim()) {
            result.halfLifeOriginal.qualifier = row.operator_hl;
        }
    }

    if (originalValue?.toUpperCase() === "STABLE") {
        result.stability = "stable";
        return result;
    }

    const halfLife = mapMeasurement({
        value: row.half_life_sec,
        uncertainty: row.unc_hls,
        qualifier: row.operator_hl,
        unit: "s",
        fieldName: "half_life_sec"
    });

    if (halfLife !== undefined) {
        if (halfLife.value <= 0) {
            throw new Error("Non-positive half-life.");
        }

        result.stability = "radioactive";
        result.halfLifeSeconds = halfLife;
    }

    return result;
}