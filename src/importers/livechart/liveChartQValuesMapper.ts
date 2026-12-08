import type { QValues } from "../../types/qValues.js";
import type { Measurement } from "../../types/measurement.js";

import type {
    LiveChartCsvRow
} from "./liveChartCsvParser.js";

import {
    mapMeasurement
} from "./liveChartMeasurementMapper.js";

function mapQValue(
    row: LiveChartCsvRow,
    valueField: string,
    uncertaintyField: string
): Measurement | undefined {
    const measurement = mapMeasurement({
        value: row[valueField],
        uncertainty: row[uncertaintyField],
        unit: "keV",
        uncertaintyNotation: "absolute",
        fieldName: valueField
    });

    if (
        measurement === undefined &&
        row[uncertaintyField]?.trim()
    ) {
        throw new Error(
            `Q-value uncertainty without value: ${valueField}`
        );
    }

    return measurement;
}

export function mapLiveChartQValues(
    row: LiveChartCsvRow
): QValues | undefined {
    const qValues: QValues = {};

    const betaMinus = mapQValue(
        row, "qbm", "unc_qb"
    );

    const betaDelayedNeutron = mapQValue(
        row, "qbm_n", "unc_qbmn"
    );

    const alpha = mapQValue(
        row, "qa", "unc_qa"
    );

    const electronCapture = mapQValue(
        row, "qec", "unc_qec"
    );

    if (betaMinus !== undefined) {
        qValues.betaMinusKeV = betaMinus;
    }

    if (betaDelayedNeutron !== undefined) {
        qValues.betaDelayedNeutronKeV = betaDelayedNeutron;
    }

    if (alpha !== undefined) {
        qValues.alphaKeV = alpha;
    }

    if (electronCapture !== undefined) {
        qValues.electronCaptureKeV = electronCapture;
    }

    if (Object.keys(qValues).length === 0) {
        return undefined;
    }

    return qValues;
}