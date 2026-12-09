import { mkdir, readFile, writeFile } from "node:fs/promises";
import assert from "node:assert/strict";

import {
    fetchNubaseData,
    NUBASE_VERSION
} from "../dist/importers/nubase/nubaseClient.js";

import {
    parseNubaseStates
} from "../dist/importers/nubase/nubaseParser.js";

const DATA_DIRECTORY = "data/raw/nubase";
const FILE_PATH = `${DATA_DIRECTORY}/nubase.mas26`;
const ATOMIC_NUMBER = 54;

async function loadNubaseData() {
    try {
        const text = await readFile(FILE_PATH, "utf8");

        console.log("Loading NUBASE data from cache...");

        return text;
    } catch (error) {
        if (error.code !== "ENOENT") {
            throw error;
        }
    }

    console.log("Downloading NUBASE data...");

    const text = await fetchNubaseData();

    await mkdir(DATA_DIRECTORY, {
        recursive: true
    });

    await writeFile(FILE_PATH, text, "utf8");

    return text;
}

async function main() {
    const text = await loadNubaseData();

    const states = parseNubaseStates(
        text,
        ATOMIC_NUMBER
    );

    const isomers = states.filter(
        state => state.classification === "isomer"
    );

    const review = states.filter(
        state => state.classification === "review"
    );

    // Check known test isotope
    const xe135m = isomers.find(
        state =>
            state.massNumber === 135 &&
            state.stateSymbol === "m"
    );

    assert.ok(xe135m);
    assert.equal(xe135m.excitationEnergyRaw, "526.551");

    console.log(`\nNUBASE${NUBASE_VERSION} xenon isomers:`);

    console.table(states.map(state => ({
        A: state.massNumber,
        code: state.sourceStateCode,
        designation: state.designation,
        classification: state.classification,
        energyKeV: state.excitationEnergyRaw,
        energyUncertainty: state.excitationUncertaintyRaw,
        flags: state.orderingFlags,
        halfLife: state.halfLifeRaw,
        unit: state.halfLifeUnit,
        spinParity: state.spinParityRaw
    })));

    console.log("\nImport summary:");

    console.table({
        version: NUBASE_VERSION,
        excitedStates: states.length,
        identifiedIsomers: isomers.length,
        requiresReview: review.length
    });

    console.log("\nNUBASE import completed successfully.");
}

main().catch(error => {
    console.error("NUBASE import failed:");
    console.error(error);

    process.exitCode = 1;
});