import { JsonResourceCatalog } from "./jsonResourceCatalog.js";

import type { NuclearDataset } from "../types/dataset.js";
import type { NuclideIndex } from "../types/nuclideIndex.js";
import type { EnergyLevel } from "../types/energyLevel.js";

import { validateNuclearDataset }
    from "../validation/nuclearDatasetValidator.js";

import { validateCrossDataset }
    from "../validation/crossDatasetValidator.js";

export function createPreviewLevelLoader(
    index: NuclideIndex,
    dataset: NuclearDataset
) {
    const catalog = new JsonResourceCatalog<EnergyLevel[]>(
    new Map([
        ["preview", "./data/raw/lazy-preview/energy-levels.json"]
    ]),
    data => {

        if (!Array.isArray(data)) {
            throw new Error("Invalid energy level resource.");
        }

        const combined = {
            ...dataset,
            energyLevels: data
        };

        if (
            !validateNuclearDataset(combined).valid ||
            !validateCrossDataset(index, combined).valid
        ) {
            throw new Error("Energy level validation failed.");
        }

        return data;
    });

    return async (z: number, a: number) => {
        const levels = await catalog.load("preview");

        return levels.filter(
            level =>
                level.atomicNumber === z &&
                level.massNumber === a
        );
    };
}
