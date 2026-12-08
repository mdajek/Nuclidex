import type { EnergyLevel } from "../../types/energyLevel.js";
import type { NuclearRecordSource } from "../../types/nuclide.js";
import type { LiveChartCsvRow } from "./liveChartCsvParser.js";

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

export function mapLiveChartEnergyLevel(
    row: LiveChartCsvRow
): EnergyLevel {
    const atomicNumber = parseRequiredNumber(row.z, "z");
    const neutronNumber = parseRequiredNumber(row.n, "n");
    const levelIndex = parseRequiredNumber(row.idx, "idx");

    const massNumber = atomicNumber + neutronNumber;

    if (
        !Number.isSafeInteger(atomicNumber) ||
        !Number.isSafeInteger(neutronNumber) ||
        !Number.isSafeInteger(massNumber) ||
        !Number.isSafeInteger(levelIndex) ||
        atomicNumber < 0 ||
        neutronNumber < 0 ||
        massNumber < 1 ||
        levelIndex < 0
    ) {
        throw new Error("Invalid energy level identification.");
    }

    const level: EnergyLevel = {
        atomicNumber,
        massNumber,
        levelIndex,
        ...mapLiveChartHalfLife(row)
    };

    // Nuclear energy
    const energy = mapMeasurement({
        value: row.energy,
        uncertainty: row.unc_e,
        unit: "keV",
        fieldName: "energy"
    });

    const energyShift = row.energy_shift?.trim();

    if (energyShift) {
        level.energyShift = energyShift;

        if (energy !== undefined) {
            level.relativeEnergyKeV = energy;
        }
    } else if (energy !== undefined) {
        level.excitationEnergyKeV = energy;
    }

    const riplShift = parseOptionalNumber(
        row.ripl_shift,
        "ripl_shift"
    );

    if (riplShift !== undefined) {
        level.riplShiftKeV = riplShift;
    }

    // Nuclear structure
    const spinParity = row.jp?.trim();

    if (spinParity) {
        level.spinParity = spinParity;
    }

    const spinParityOrder = parseOptionalNumber(
        row.jp_order,
        "jp_order"
    );

    if (spinParityOrder !== undefined) {
        if (
            !Number.isSafeInteger(spinParityOrder) ||
            spinParityOrder < 0
        ) {
            throw new Error("Invalid spin-parity order.");
        }

        level.spinParityOrder = spinParityOrder;
    }

    const isospin = row.isospin?.trim();

    if (isospin) {
        level.isospin = isospin;
    }

    // Nuclear moments
    const magneticDipole = mapMeasurement({
        value: row.magnetic_dipole,
        uncertainty: row.unc_mn,
        unit: "µN",
        fieldName: "magnetic_dipole"
    });

    if (magneticDipole !== undefined) {
        level.magneticDipoleMomentMuN = magneticDipole;
    }

    const electricQuadrupole = mapMeasurement({
        value: row.electric_quadrupole,
        uncertainty: row.unc_eq,
        unit: "barn",
        fieldName: "electric_quadrupole"
    });

    if (electricQuadrupole !== undefined) {
        level.electricQuadrupoleMomentBarn = electricQuadrupole;
    }

    // Nuclear decay
    const decays = mapLiveChartDecays(
        row,
        atomicNumber,
        massNumber
    );

    level.decays = decays;

    level.decayCoverage =
        decays.length > 0 ? "partial" : "unknown";

    // Data provenance
    const source: NuclearRecordSource = {
        sourceId: "iaea-livechart",
        fieldGroup: "levels"
    };

    if (row.Extraction_date?.trim()) {
        source.extractionDate = row.Extraction_date;
    }

    if (row["ENSDF_publication_cut-off"]?.trim()) {
        source.ensdfPublicationCutoff =
            row["ENSDF_publication_cut-off"];
    }

    if (row.ENSDF_authors?.trim()) {
        source.ensdfAuthors = row.ENSDF_authors;
    }

    level.sources = [source];

    return level;
}

export function mapLiveChartEnergyLevels(
    rows: LiveChartCsvRow[]
): EnergyLevel[] {
    return rows.map(mapLiveChartEnergyLevel);
}