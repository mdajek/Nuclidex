import type { Measurement, MeasurementSource } from "./measurement.js";
import type { Decay } from "./decay.js";
import type { NuclearRecordSource } from "./nuclide.js";

export interface EnergyLevel {
    // Identification
    atomicNumber: number;
    massNumber: number;
    levelIndex: number;
    stateIndex?: number;

    // Energy
    excitationEnergyKeV?: Measurement;
    relativeEnergyKeV?: Measurement;
    energyShift?: string;
    riplShiftKeV?: number;

    // Nuclear structure
    spinParity?: string;
    spinParityOrder?: number;
    isospin?: string;

    // Stability and half-life
    stability?: "stable" | "radioactive";
    halfLifeSeconds?: Measurement;
    halfLifeOriginal?: MeasurementSource;

    // Nuclear moments
    magneticDipoleMomentMuN?: Measurement;
    electricQuadrupoleMomentBarn?: Measurement;

    // Nuclear decay
    decays?: Decay[];
    decayCoverage?: "complete" | "partial" | "unknown";

    // Data provenance
    sources?: NuclearRecordSource[];
}