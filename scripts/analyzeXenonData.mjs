import { readFile } from "node:fs/promises";

import {
    parseLiveChartCsv
} from "../dist/importers/livechart/liveChartCsvParser.js";

import {
    discoverLiveChartIsotopes
} from "../dist/importers/livechart/liveChartIsotopeDiscovery.js";

import {
    mapDecayMode
} from "../dist/importers/livechart/liveChartDecayMapper.js";

const ELEMENT = {
    atomicNumber: 54,
    symbol: "Xe",
    name: "Xenon"
};

const DATA_DIRECTORY = "data/raw/livechart";

async function main() {
    const groundCsv = await readFile(
        `${DATA_DIRECTORY}/all_ground_states.csv`,
        "utf8"
    );

    const isotopes = discoverLiveChartIsotopes(
        parseLiveChartCsv(groundCsv),
        ELEMENT
    );

    const decayModes = new Map();
    const unknownDecays = [];
    const shiftedLevels = [];
    const missingHalfLives = [];

    function analyzeDecays(row, isotope, fieldGroup) {
        for (const index of [1, 2, 3]) {
            const sourceMode =
                row[`decay_${index}`]?.trim();

            if (!sourceMode) {
                continue;
            }

            decayModes.set(
                sourceMode,
                (decayModes.get(sourceMode) ?? 0) + 1
            );

            if (mapDecayMode(sourceMode) === "unknown") {
                unknownDecays.push({
                    isotope: isotope.apiIdentifier,
                    fieldGroup,
                    levelIndex: row.idx ?? "ground",
                    sourceMode,
                    percentage: row[`decay_${index}_%`]
                });
            }
        }
    }

    for (const isotope of isotopes) {
        const ground = isotope.groundStateRow;

        analyzeDecays(
            ground,
            isotope,
            "ground_states"
        );

        if (
            !ground.half_life_sec?.trim() &&
            ground.half_life?.trim().toUpperCase() !== "STABLE"
        ) {
            missingHalfLives.push({
                isotope: isotope.apiIdentifier,
                halfLife: ground.half_life,
                unit: ground.unit_hl,
                qualifier: ground.operator_hl
            });
        }

        const levelsCsv = await readFile(
            `${DATA_DIRECTORY}/${isotope.apiIdentifier}_levels.csv`,
            "utf8"
        );

        const rows = parseLiveChartCsv(levelsCsv);

        for (const row of rows) {
            analyzeDecays(row, isotope, "levels");

            if (row.energy_shift?.trim()) {
                shiftedLevels.push({
                    isotope: isotope.apiIdentifier,
                    levelIndex: row.idx,
                    energyKeV: row.energy,
                    energyShift: row.energy_shift,
                    riplShift: row.ripl_shift,
                    spinParity: row.jp,
                    halfLife: row.half_life,
                    unit: row.unit_hl
                });
            }
        }

        // Inspect all Xe-133 energy levels
        if (isotope.massNumber === 133) {
            console.log("\nXe-133 energy level analysis:");

            console.table(rows.map(row => ({
                index: row.idx,
                energyKeV: row.energy,
                uncertainty: row.unc_e,
                shift: row.energy_shift,
                riplShift: row.ripl_shift,
                spinParity: row.jp,
                halfLife: row.half_life,
                unit: row.unit_hl
            })));
        }

        // Inspect Xe-124 decay energetics
        if (isotope.massNumber === 124) {
            console.log("\nXe-124 decay analysis:");

            console.table({
                halfLife: ground.half_life,
                unit: ground.unit_hl,
                qualifier: ground.operator_hl,
                decay1: ground.decay_1,
                branching1: ground["decay_1_%"],
                decay2: ground.decay_2,
                branching2: ground["decay_2_%"],
                decay3: ground.decay_3,
                branching3: ground["decay_3_%"]
            });
        }
    }

    console.log("\nAll decay modes:");

    console.table(
        [...decayModes.entries()]
            .sort(([a], [b]) => a.localeCompare(b))
            .map(([sourceMode, count]) => ({
                sourceMode,
                mappedMode: mapDecayMode(sourceMode),
                count
            }))
    );

    console.log("\nUnknown decay modes:");
    console.table(unknownDecays);

    console.log("\nLevels with unknown energy shifts:");
    console.table(shiftedLevels);

    console.log("\nGround states without numeric half-life:");
    console.table(missingHalfLives);

    console.log("\nAnalysis summary:");

    console.table({
        isotopes: isotopes.length,
        uniqueDecayModes: decayModes.size,
        unknownDecayRecords: unknownDecays.length,
        shiftedLevels: shiftedLevels.length,
        missingHalfLives: missingHalfLives.length
    });

    console.log("\nXenon source data analysis completed.");
}

main().catch(error => {
    console.error("Source data analysis failed:");
    console.error(error);

    process.exitCode = 1;
});