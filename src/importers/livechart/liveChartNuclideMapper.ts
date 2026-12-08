import type {
    Nuclide,
    NuclearRecordSource
} from "../../types/nuclide.js";

import type {
    LiveChartCsvRow
} from "./liveChartCsvParser.js";

import {
    parseRequiredNumber,
    parseOptionalNumber
} from "./liveChartValueParser.js";

import {
    mapMeasurement
} from "./liveChartMeasurementMapper.js";

import {
    mapLiveChartHalfLife
} from "./liveChartHalfLifeMapper.js";

import {
    mapLiveChartDecays
} from "./liveChartDecayMapper.js";

import {
    mapLiveChartQValues
} from "./liveChartQValuesMapper.js";

export function mapLiveChartGroundState(
    row: LiveChartCsvRow
): Nuclide {
    const atomicNumber = parseRequiredNumber(row.z, "z");
    const neutronNumber = parseRequiredNumber(row.n, "n");

    const massNumber = atomicNumber + neutronNumber;

    if (
        !Number.isSafeInteger(atomicNumber) ||
        !Number.isSafeInteger(neutronNumber) ||
        !Number.isSafeInteger(massNumber) ||
        atomicNumber < 0 ||
        neutronNumber < 0 ||
        massNumber < 1
    ) {
        throw new Error("Invalid nuclide identification.");
    }

    const nuclide: Nuclide = {
        atomicNumber,
        massNumber,
        stateIndex: 0,
        ...mapLiveChartHalfLife(row)
    };

    // Nuclear measurements
    const measurements = [
        ["chargeRadiusFm", "radius", "unc_r", "fm", 1],
        ["naturalAbundance", "abundance", "unc_a", "%", 0.01],
        ["atomicMassU", "atomic_mass", "unc_am", "µu", 1e-6],
        ["massExcessKeV", "massexcess", "unc_me", "keV", 1],
        ["bindingEnergyPerNucleonKeV", "binding", "unc_ba", "keV/nucleon", 1],
        ["neutronSeparationEnergyKeV", "sn", "unc_sn", "keV", 1],
        ["protonSeparationEnergyKeV", "sp", "unc_sp", "keV", 1],
        ["magneticDipoleMomentMuN", "magnetic_dipole", "unc_md", "µN", 1],
        ["electricQuadrupoleMomentBarn", "electric_quadrupole", "unc_eq", "barn", 1]
    ] as const;

    for (const [
        property,
        valueField,
        uncertaintyField,
        unit,
        scale
    ] of measurements) {
        const measurement = mapMeasurement({
            value: row[valueField],
            uncertainty: row[uncertaintyField],
            unit,
            scale,
            fieldName: valueField
        });

        if (measurement !== undefined) {
            nuclide[property] = measurement;
        }
    }

    // Nuclear energy
    const energy = mapMeasurement({
        value: row.energy,
        uncertainty: row.unc_e,
        unit: "keV",
        fieldName: "energy"
    });

    const energyShift = row.energy_shift?.trim();

    if (energyShift) {
        nuclide.energyShift = energyShift;

        if (energy !== undefined) {
            nuclide.relativeEnergyKeV = energy;
        }
    } else if (energy !== undefined) {
        nuclide.excitationEnergyKeV = energy;
    }

    const riplShift = parseOptionalNumber(
        row.ripl_shift,
        "ripl_shift"
    );

    if (riplShift !== undefined) {
        nuclide.riplShiftKeV = riplShift;
    }

    // Text properties
    const textFields = [
        ["spinParity", "jp"],
        ["isospin", "isospin"],
        ["massExcessSystematics", "me_systematics"]
    ] as const;

    for (const [property, field] of textFields) {
        const value = row[field]?.trim();

        if (value) {
            nuclide[property] = value;
        }
    }

    // Discovery year
    const discoveryYear = parseOptionalNumber(
        row.discovery,
        "discovery"
    );

    if (discoveryYear !== undefined) {
        if (!Number.isSafeInteger(discoveryYear) || discoveryYear < 1) {
            throw new Error("Invalid discovery year.");
        }

        nuclide.discoveryYear = discoveryYear;
    }

    // Nuclear decay
    const decays = mapLiveChartDecays(
        row,
        atomicNumber,
        massNumber
    );

    nuclide.decays = decays;

    nuclide.decayCoverage =
        decays.length > 0 ? "partial" : "unknown";

    if (
        decays.length > 0 &&
        nuclide.stability === undefined
    ) {
        nuclide.stability = "radioactive";
    }

    // Q-values
    const qValues = mapLiveChartQValues(row);

    if (qValues !== undefined) {
        nuclide.qValues = qValues;
    }

    // Data provenance
    const source: NuclearRecordSource = {
        sourceId: "iaea-livechart",
        fieldGroup: "ground_states"
    };

    if (row.Extraction_date?.trim()) {
        source.extractionDate = row.Extraction_date;
    }

    if (row["ENSDFpublicationcut-off"]?.trim()) {
        source.ensdfPublicationCutoff =
            row["ENSDFpublicationcut-off"];
    }

    if (row.ENSDFauthors?.trim()) {
        source.ensdfAuthors = row.ENSDFauthors;
    }

    nuclide.sources = [source];

    return nuclide;
}