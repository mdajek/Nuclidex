import type { Element } from "./element.js";
import type { Nuclide } from "./nuclide.js";
import type { EnergyLevel } from "./energyLevel.js";

export interface DataSource {
    id: string;
    name: string;
    url: string;
    version?: string;
    extractionDate?: string;
}

export interface NuclearDataset {
    // Dataset metadata
    schemaVersion: number;
    generatedAt?: string;

    // Nuclear data
    elements: Element[];
    nuclides: Nuclide[];
    energyLevels: EnergyLevel[];

    // Data sources
    sources: DataSource[];
}