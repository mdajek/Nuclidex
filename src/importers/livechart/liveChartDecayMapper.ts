import type {
    Decay,
    DecayMode,
    DaughterNuclide
} from "../../types/decay.js";

import type {
    LiveChartCsvRow
} from "./liveChartCsvParser.js";

import {
    mapMeasurement
} from "./liveChartMeasurementMapper.js";

const DECAY_MODES = new Map<string, DecayMode>([
    ["A", "alpha"],
    ["B-", "beta-minus"],
    ["B+", "beta-plus"],
    ["EC", "electron-capture"],
    ["2B-", "double-beta-minus"],
    ["2B+", "double-beta-plus-family"],
    ["2EC", "double-electron-capture"],
    ["EC+B+", "electron-capture-beta-plus"],
    ["P", "proton-emission"],
    ["N", "neutron-emission"],
    ["2P", "two-proton-emission"],
    ["2N", "two-neutron-emission"],
    ["B-N", "beta-delayed-neutron"],
    ["B-2N", "beta-delayed-two-neutrons"],
    ["B+P", "beta-delayed-proton"],
    ["ECP", "electron-capture-delayed-proton"],
    ["IT", "isomeric-transition"],
    ["SF", "spontaneous-fission"]
]);

export function mapDecayMode(
    raw: string
): DecayMode {
    const normalized = raw.trim().toUpperCase();

    return DECAY_MODES.get(normalized) ?? "unknown";
}

function validateNuclide(
    atomicNumber: number,
    massNumber: number
): void {
    if (
        !Number.isSafeInteger(atomicNumber) ||
        !Number.isSafeInteger(massNumber) ||
        atomicNumber < 0 ||
        massNumber < 1 ||
        atomicNumber > massNumber
    ) {
        throw new Error(
            `Invalid nuclide: Z=${atomicNumber}, A=${massNumber}`
        );
    }
}

export function calculateDaughterNuclide(
    mode: DecayMode,
    atomicNumber: number,
    massNumber: number
): DaughterNuclide | undefined {
    validateNuclide(atomicNumber, massNumber);

    let deltaZ = 0;
    let deltaA = 0;

    switch (mode) {
        case "alpha":
            deltaZ = -2;
            deltaA = -4;
            break;

        case "beta-minus":
            deltaZ = 1;
            break;

        case "beta-plus":
        case "electron-capture":
        case "electron-capture-beta-plus":
            deltaZ = -1;
            break;

        case "double-beta-minus":
            deltaZ = 2;
            break;

        case "double-beta-plus":
        case "double-electron-capture":
        case "double-beta-plus-family":
        case "electron-capture-beta-plus-combined":
            deltaZ = -2;
            break;

        case "proton-emission":
            deltaZ = -1;
            deltaA = -1;
            break;

        case "neutron-emission":
            deltaA = -1;
            break;

        case "two-proton-emission":
            deltaZ = -2;
            deltaA = -2;
            break;

        case "two-neutron-emission":
            deltaA = -2;
            break;

        case "beta-delayed-neutron":
            deltaZ = 1;
            deltaA = -1;
            break;

        case "beta-delayed-two-neutrons":
            deltaZ = 1;
            deltaA = -2;
            break;

        case "beta-delayed-proton":
        case "electron-capture-delayed-proton":
            deltaZ = -2;
            deltaA = -1;
            break;

        case "isomeric-transition":
            break;

        default:
            return undefined;
    }

    const daughter: DaughterNuclide = {
        atomicNumber: atomicNumber + deltaZ,
        massNumber: massNumber + deltaA
    };

    validateNuclide(
        daughter.atomicNumber,
        daughter.massNumber
    );

    return daughter;
}

export function mapLiveChartDecays(
    row: LiveChartCsvRow,
    atomicNumber: number,
    massNumber: number
): Decay[] {
    validateNuclide(atomicNumber, massNumber);

    const decays: Decay[] = [];

    for (const index of [1, 2, 3]) {
        const sourceMode = row[`decay_${index}`]?.trim();
        const percentage = row[`decay_${index}_%`];
        const uncertainty = row[`unc_${index}`];

        if (!sourceMode) {
            if (percentage?.trim() || uncertainty?.trim()) {
                throw new Error(
                    `Missing decay mode in decay_${index}`
                );
            }

            continue;
        }

        const mode = mapDecayMode(sourceMode);

        const decay: Decay = {
            mode,
            sourceMode
        };

        const branchingRatio = mapMeasurement({
            value: percentage,
            uncertainty,
            unit: "%",
            uncertaintyNotation: "absolute",
            scale: 0.01,
            fieldName: `decay_${index}_%`
        });

        if (branchingRatio !== undefined) {
            if (
                branchingRatio.value < 0 ||
                branchingRatio.value > 1
            ) {
                throw new Error(
                    `Invalid branching ratio: ${percentage}%`
                );
            }

            decay.branchingRatio = branchingRatio;
        } else if (uncertainty?.trim()) {
            throw new Error(
                `Decay uncertainty without branching ratio`
            );
        }

        const daughter = calculateDaughterNuclide(
            mode,
            atomicNumber,
            massNumber
        );

        if (daughter !== undefined) {
            decay.daughter = daughter;
        }

        decays.push(decay);
    }

    return decays;
}