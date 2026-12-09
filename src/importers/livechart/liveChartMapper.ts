import type { Element } from "../../types/element.js";
import type { NuclearDataset } from "../../types/dataset.js";

import type {
    IsomerAssignment
} from "./liveChartIsomerMapper.js";

import {
    parseLiveChartCsv
} from "./liveChartCsvParser.js";

import {
    mapLiveChartGroundState
} from "./liveChartNuclideMapper.js";

import {
    mapLiveChartEnergyLevels
} from "./liveChartEnergyLevelMapper.js";

import {
    mapLiveChartIsomers
} from "./liveChartIsomerMapper.js";

export interface LiveChartNuclideInput {
    massNumber: number;
    groundStateCsv: string;
    levelsCsv: string;
    confirmedIsomers: readonly IsomerAssignment[];
}

export function mapLiveChartDataset(
    element: Element,
    inputs: readonly LiveChartNuclideInput[]
): NuclearDataset {
    if (inputs.length === 0) {
        throw new Error("No LiveChart nuclide data provided.");
    }

    const dataset: NuclearDataset = {
        schemaVersion: 1,
        generatedAt: new Date().toISOString(),

        elements: [{ ...element }],
        nuclides: [],
        energyLevels: [],

        sources: [
            {
                id: "iaea-livechart",
                name: "IAEA LiveChart",
                url: "https://nds.iaea.org/relnsd/v1/data"
            }
        ]
    };

    const processedMassNumbers = new Set<number>();

    for (const input of inputs) {
        if (processedMassNumbers.has(input.massNumber)) {
            throw new Error(
                `Duplicate mass number: ${input.massNumber}`
            );
        }

        // Parse CSV data
        const groundRows = parseLiveChartCsv(
            input.groundStateCsv
        );

        const levelRows = parseLiveChartCsv(
            input.levelsCsv
        );

        if (groundRows.length !== 1) {
            throw new Error(
                "Expected exactly one ground state record."
            );
        }

        // Map ground state
        const groundRow = groundRows[0];

        if (groundRow === undefined) {
            throw new Error("Missing ground state record.");
        }

        const groundState = mapLiveChartGroundState(
            groundRow
        );

        if (
            groundState.atomicNumber !== element.atomicNumber ||
            groundState.massNumber !== input.massNumber
        ) {
            throw new Error("Unexpected nuclide identification.");
        }

        // Map energy levels
        const levels = mapLiveChartEnergyLevels(levelRows);

        // Link ground state and confirmed isomers
        const result = mapLiveChartIsomers(
            groundState,
            levels,
            input.confirmedIsomers
        );

        // Add mapped records to the dataset
        dataset.nuclides.push(...result.nuclides);
        dataset.energyLevels.push(...result.energyLevels);

        processedMassNumbers.add(input.massNumber);
    }

    // Sort nuclides
    dataset.nuclides.sort(
        (a, b) =>
            a.massNumber - b.massNumber ||
            a.stateIndex - b.stateIndex
    );

    // Sort energy levels
    dataset.energyLevels.sort(
        (a, b) =>
            a.massNumber - b.massNumber ||
            a.levelIndex - b.levelIndex
    );

    return dataset;
}