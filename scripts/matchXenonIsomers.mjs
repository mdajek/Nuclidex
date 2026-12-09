import { readFile } from "node:fs/promises";

import {
    parseNubaseStates
} from "../dist/importers/nubase/nubaseParser.js";

import {
    matchNubaseIsomer
} from "../dist/importers/nubase/nubaseIsomerMatcher.js";

import {
    parseLiveChartCsv
} from "../dist/importers/livechart/liveChartCsvParser.js";

import {
    mapLiveChartEnergyLevels
} from "../dist/importers/livechart/liveChartEnergyLevelMapper.js";

const ATOMIC_NUMBER = 54;

const NUBASE_FILE =
    "data/raw/nubase/nubase.mas26";

const LIVECHART_DIRECTORY =
    "data/raw/livechart";

async function main() {
    const nubaseText = await readFile(
        NUBASE_FILE,
        "utf8"
    );

    const states = parseNubaseStates(
        nubaseText,
        ATOMIC_NUMBER
    );

    const levelCache = new Map();
    const matches = [];

    console.log("Matching xenon isomers...");

    for (const state of states) {
        // Load energy levels only once per isotope
        if (!levelCache.has(state.massNumber)) {
            const filePath =
                `${LIVECHART_DIRECTORY}/` +
                `${state.massNumber}xe_levels.csv`;

            const csv = await readFile(filePath, "utf8");

            const rows = parseLiveChartCsv(csv);
            const levels = mapLiveChartEnergyLevels(rows);

            levelCache.set(state.massNumber, levels);
        }

        const levels = levelCache.get(state.massNumber);

        const match = matchNubaseIsomer(
            state,
            levels
        );

        matches.push(match);
    }

    // Detect conflicting assignments
    const usedLevels = new Map();

    for (const match of matches) {
        if (match.status !== "candidate") {
            continue;
        }

        const level = match.candidates[0].level;

        const key =
            `${level.atomicNumber}:` +
            `${level.massNumber}:` +
            `${level.levelIndex}`;

        usedLevels.set(
            key,
            (usedLevels.get(key) ?? 0) + 1
        );
    }

    for (const match of matches) {
        if (match.status !== "candidate") {
            continue;
        }

        const level = match.candidates[0].level;

        const key =
            `${level.atomicNumber}:` +
            `${level.massNumber}:` +
            `${level.levelIndex}`;

        if (usedLevels.get(key) > 1) {
            match.status = "review";
        }
    }

    // Display matching results
    console.log("\nIsomer matching results:");

    console.table(matches.map(match => {
        const candidate = match.candidates.length === 1
            ? match.candidates[0]
            : undefined;

        return {
            isomer: match.state.designation,
            status: match.status,
            candidates: match.candidates.length,
            levelIndex: candidate?.level.levelIndex,
            nubaseKeV: match.state.excitationEnergyRaw,
            livechartKeV:
                candidate?.level.excitationEnergyKeV?.value,
            differenceKeV:
                candidate?.energyDifferenceKeV.toFixed(6)
        };
    }));

    // Compare additional nuclear properties
    console.log("\nNuclear property comparison:");

    console.table(
        matches
            .filter(match => match.candidates.length === 1)
            .map(match => {
                const level = match.candidates[0].level;

                return {
                    isomer: match.state.designation,
                    nubaseSpin: match.state.spinParityRaw,
                    livechartSpin: level.spinParity,
                    nubaseHalfLife:
                        match.state.halfLifeRaw,
                    nubaseUnit:
                        match.state.halfLifeUnit,
                    livechartHalfLife:
                        level.halfLifeOriginal?.value,
                    livechartUnit:
                        level.halfLifeOriginal?.unit
                };
            })
    );

    // Display unresolved matches
    for (const match of matches) {
        if (match.status === "candidate") {
            continue;
        }

        console.log(
            "\nUnresolved isomer:",
            match.state.designation,
            match.status
        );

        console.table(match.candidates.map(candidate => ({
            levelIndex: candidate.level.levelIndex,
            energyKeV:
                candidate.level.excitationEnergyKeV?.value,
            spinParity: candidate.level.spinParity,
            differenceKeV: candidate.energyDifferenceKeV,
            toleranceKeV: candidate.toleranceKeV
        })));
    }

    console.log("\nMatching summary:");

    console.table({
        nubaseStates: states.length,
        candidate: matches.filter(
            match => match.status === "candidate"
        ).length,
        ambiguous: matches.filter(
            match => match.status === "ambiguous"
        ).length,
        unmatched: matches.filter(
            match => match.status === "unmatched"
        ).length,
        review: matches.filter(
            match => match.status === "review"
        ).length
    });

    console.log("\nIsomer matching completed.");
}

main().catch(error => {
    console.error("Isomer matching failed:");
    console.error(error);

    process.exitCode = 1;
});