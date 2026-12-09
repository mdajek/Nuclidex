import type {
    Nuclide,
    NuclearRecordSource
} from "../../types/nuclide.js";

import type {
    Measurement,
    MeasurementProvenance
} from "../../types/measurement.js";

type LiveChartRecord =
    Pick<Nuclide, "atomicNumber" | "massNumber">
    & Partial<Nuclide>;

const MEASUREMENT_FIELDS = [
    ["halfLifeSeconds", "half_life_sec"],
    ["excitationEnergyKeV", "energy"],
    ["relativeEnergyKeV", "energy"],
    ["atomicMassU", "atomic_mass"],
    ["massExcessKeV", "massexcess"],
    ["bindingEnergyPerNucleonKeV", "binding"],
    ["neutronSeparationEnergyKeV", "sn"],
    ["protonSeparationEnergyKeV", "sp"],
    ["chargeRadiusFm", "radius"],
    ["magneticDipoleMomentMuN", "magnetic_dipole"],
    ["electricQuadrupoleMomentBarn", "electric_quadrupole"],
    ["naturalAbundance", "abundance"]
] as const;

const Q_VALUE_FIELDS = [
    ["betaMinusKeV", "qbm"],
    ["betaDelayedNeutronKeV", "qbm_n"],
    ["alphaKeV", "qa"],
    ["electronCaptureKeV", "qec"]
] as const;

export function attachLiveChartProvenance(
    record: LiveChartRecord,
    source: NuclearRecordSource
): void {
    const recordId =
        `${record.atomicNumber}:` +
        `${record.massNumber}:` +
        `${record.levelIndex ?? 0}`;

    function attach(
        measurement: Measurement | undefined,
        field: string
    ): void {
        if (measurement === undefined) {
            return;
        }

        const provenance: MeasurementProvenance = {
            ...source,
            recordId,
            field
        };

        measurement.source = provenance;
    }

    // Main nuclear properties
    for (const [property, field] of MEASUREMENT_FIELDS) {
        attach(record[property], field);
    }

    // Nuclear Q-values
    for (const [property, field] of Q_VALUE_FIELDS) {
        attach(record.qValues?.[property], field);
    }

    // Decay branching ratios
    for (const decay of record.decays ?? []) {
        attach(
            decay.branchingRatio,
            `decay:${decay.sourceMode ?? decay.mode}`
        );
    }
}
