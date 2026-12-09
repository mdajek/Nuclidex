import type {
    NuclearDataset
} from "../types/dataset.js";

import type {
    NuclideIndex
} from "../types/nuclideIndex.js";

const NUCLIDE_INDEX_URL =
    "./data/nuclide-index.json";

const NUCLEAR_DATASET_URL =
    "./data/nuclidex.json";

async function loadJson<T>(
    url: string
): Promise<T> {

    const response = await fetch(url);

    if (!response.ok) {
        throw new Error(
            `Failed to load ${url}: ` +
            `HTTP ${response.status}`
        );
    }

    return await response.json() as T;
}

export async function loadNuclideIndex():
    Promise<NuclideIndex> {

    return loadJson<NuclideIndex>(
        NUCLIDE_INDEX_URL
    );
}

export async function loadNuclearDataset():
    Promise<NuclearDataset> {

    return loadJson<NuclearDataset>(
        NUCLEAR_DATASET_URL
    );
}

export interface LoadedNuclearData {
    index: NuclideIndex;
    dataset: NuclearDataset;
}

export async function loadNuclearData():
    Promise<LoadedNuclearData> {

    const [index, dataset] = await Promise.all([
        loadNuclideIndex(),
        loadNuclearDataset()
    ]);

    return {
        index,
        dataset
    };
}