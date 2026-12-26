import { readFile, mkdir, writeFile } from "node:fs/promises";
import assert from "node:assert/strict";

const directory = "data/raw/lazy-preview";

const original = await readFile(
    "data/nuclidex.json",
    "utf8"
);

const dataset = JSON.parse(original);

assert.equal(dataset.elements.length, 1);
assert.equal(dataset.elements[0].symbol, "Xe");

const core = {
    ...dataset,
    energyLevels: dataset.energyLevels.filter(
        level => level.stateIndex !== undefined
    )
};

const coreJson = JSON.stringify(core);
const levelsJson = JSON.stringify(dataset.energyLevels);

await mkdir(directory, { recursive: true });

await writeFile(
    `${directory}/nuclidex.json`,
    coreJson,
    "utf8"
);

await writeFile(
    `${directory}/energy-levels.json`,
    levelsJson,
    "utf8"
);

const toMiB = value =>
    (Buffer.byteLength(value, "utf8") / 1024 ** 2).toFixed(3);

console.table({
    originalMiB: toMiB(original),
    coreMiB: toMiB(coreJson),
    levelsMiB: toMiB(levelsJson),
    originalLevels: dataset.energyLevels.length,
    coreLevels: core.energyLevels.length
});
