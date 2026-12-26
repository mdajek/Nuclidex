import { readFile } from "node:fs/promises";

import {
    parseNubaseStates
} from "../dist/importers/nubase/nubaseParser.js";

const source = await readFile(
    "data/raw/nubase/nubase.mas26",
    "utf8"
);

const states = parseNubaseStates(source).filter(
    state => state.atomicNumber >= 1 && state.atomicNumber <= 118
);

const groups = new Map();

for (const state of states) {
    const key = `${state.sourceStateCode}:${state.stateSymbol}`;

    if (!groups.has(key)) {
        groups.set(key, {
            code: state.sourceStateCode,
            symbol: state.stateSymbol,
            classification: state.classification,
            count: 0
        });
    }

    groups.get(key).count++;
}

console.log("\nNUBASE state classifications:");

console.table(
    [...groups.values()].sort(
        (a, b) => a.code - b.code
    )
);

console.log("\nNUBASE audit summary:");

console.table({
    elements: new Set(
        states.map(s => s.atomicNumber)
    ).size,
    excitedStates: states.length,
    recognizedIsomers: states.filter(
        s => s.classification === "isomer"
    ).length,
    requiresReview: states.filter(
        s => s.classification === "review"
    ).length
});
