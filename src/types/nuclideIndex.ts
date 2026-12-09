import type {
    BasicNuclide
} from "./basicNuclide.js";

import type {
    DataSource
} from "./dataset.js";

export interface NuclideIndex {
    schemaVersion: number;
    generatedAt?: string;

    sources: DataSource[];

    nuclides: BasicNuclide[];
}