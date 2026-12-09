import type { Decay } from "./decay.js";
import type { Measurement, MeasurementSource } from "./measurement.js";
import type { QValues } from "./qValues.js";
import type {
    NuclideMeasurementComparisons
} from "./measurementResolution.js";
import type {
    DecaySourceReport
} from "./decayReport.js";

export interface NuclearRecordSource {
    sourceId: string;
    fieldGroup: "ground_states" | "levels";
    extractionDate?: string;
    ensdfPublicationCutoff?: string;
    ensdfAuthors?: string;
}

export interface Nuclide {
    // Identification
    atomicNumber: number;
    massNumber: number;
    stateIndex: number;
    levelIndex?: number;

    // Stability and nuclear structure
    stability?: "stable" | "radioactive";
    halfLifeSeconds?: Measurement;
    halfLifeOriginal?: MeasurementSource;
    excitationEnergyKeV?: Measurement;
    relativeEnergyKeV?: Measurement;
    energyShift?: string;
    riplShiftKeV?: number;
    spinParity?: string;
    isospin?: string;

    // Mass and binding energy
    atomicMassU?: Measurement;
    massExcessKeV?: Measurement;
    massExcessSystematics?: string;
    bindingEnergyPerNucleonKeV?: Measurement;
    neutronSeparationEnergyKeV?: Measurement;
    protonSeparationEnergyKeV?: Measurement;

    // Nuclear radius and moments
    chargeRadiusFm?: Measurement;
    magneticDipoleMomentMuN?: Measurement;
    electricQuadrupoleMomentBarn?: Measurement;

    // Isotopic abundance and discovery
    naturalAbundance?: Measurement;
    discoveryYear?: number;

    // Nuclear decay
    qValues?: QValues;
    decays?: Decay[];
    decayCoverage?: "complete" | "partial" | "unknown";
    decayReports?: DecaySourceReport[];

    // Data provenance
    measurementComparisons?: NuclideMeasurementComparisons;
    sources?: NuclearRecordSource[];
}