import { readFile, mkdir, writeFile, rename } from "node:fs/promises";
import { setTimeout as delay } from "node:timers/promises";
import { join } from "node:path";

import { fetchLiveChartData }
    from "../dist/importers/livechart/liveChartClient.js";

import { parseLiveChartCsv }
    from "../dist/importers/livechart/liveChartCsvParser.js";

import { mapLiveChartBasicNuclides }
    from "../dist/importers/livechart/liveChartBasicNuclideMapper.js";

import { mapLiveChartEnergyLevels }
    from "../dist/importers/livechart/liveChartEnergyLevelMapper.js";

const DATA_DIRECTORY = "data/raw/livechart";
const REQUEST_DELAY_MS = 1000;
const MAX_ATTEMPTS = 3;

const selector = process.argv[2]?.toLowerCase();
const cacheOnly = process.argv.includes("--cache-only");

if (!selector) {
    throw new Error("Specify an element symbol or all.");
}

await mkdir(DATA_DIRECTORY, { recursive: true });

const groundCsv = await readFile(
    join(DATA_DIRECTORY, "all_ground_states.csv"),
    "utf8"
);

const isotopes = mapLiveChartBasicNuclides(
    parseLiveChartCsv(groundCsv)
).filter(isotope =>
    selector === "all" ||
    isotope.symbol.toLowerCase() === selector
);

if (isotopes.length === 0) {
    throw new Error(`Unknown element: ${selector}`);
}

function validateLevels(csv, isotope) {
    const rows = parseLiveChartCsv(csv);
    const levels = mapLiveChartEnergyLevels(rows);

    if (levels.length === 0) {
        throw new Error("No energy levels.");
    }

    if (!levels.every(level =>
        level.atomicNumber === isotope.atomicNumber &&
        level.massNumber === isotope.massNumber
    )) {
        throw new Error("Unexpected nuclide identification.");
    }

    const indices = new Set(
        levels.map(level => level.levelIndex)
    );

    if (indices.size !== levels.length) {
        throw new Error("Duplicate energy levels.");
    }

    return levels;
}

function isTemporaryError(error) {
    return error.name === "TypeError" ||
        error.name === "TimeoutError" ||
        /HTTP error: (408|5\d{2})\b/.test(error.message);
}

async function downloadLevels(identifier) {
    for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt++) {
        await delay(REQUEST_DELAY_MS);

        try {
            return await fetchLiveChartData(
                "levels",
                identifier
            );
        } catch (error) {
            if (
                !isTemporaryError(error) ||
                attempt === MAX_ATTEMPTS
            ) {
                throw error;
            }

            console.warn(
                "Temporary error for " + identifier +
                ". Retrying..."
            );

            await delay(attempt * 5000);
        }
    }

    throw new Error("Download failed.");
}

async function loadLevels(isotope) {
    const identifier =
        `${isotope.massNumber}${isotope.symbol.toLowerCase()}`;

    const path = join(
        DATA_DIRECTORY,
        `${identifier}_levels.csv`
    );

    try {
        const csv = await readFile(path, "utf8");

        return {
            levels: validateLevels(csv, isotope),
            source: "cache"
        };
    } catch (error) {
        if (error.code !== "ENOENT") {
            throw error;
        }
    }

    const markerPath = path + ".no-data.json";

    try {
        const marker = JSON.parse(
            await readFile(markerPath, "utf8")
        );

        if (
            marker.identifier !== identifier ||
            marker.responseCode !== 0 ||
            marker.fieldGroup !== "levels"
        ) {
            throw new Error("Invalid no-data marker.");
        }

        return {
            levels: [],
            source: "no-data-cache"
        };
    } catch (error) {
        if (error.code !== "ENOENT") {
            throw error;
        }
    }

    if (cacheOnly) {
        throw new Error("Missing cached energy levels.");
    }

    let csv;

    try {
        csv = await downloadLevels(identifier);
    } catch (error) {
        if (error.message !== "LiveChart API error code: 0") {
            throw error;
        }

        const marker = {
            identifier,
            source: "iaea-livechart",
            fieldGroup: "levels",
            responseCode: 0,
            observedAt: new Date().toISOString()
        };

        await writeFile(
            markerPath + ".tmp",
            JSON.stringify(marker, null, 2),
            "utf8"
        );

        await rename(markerPath + ".tmp", markerPath);

        return {
            levels: [],
            source: "no-data-api"
        };
    }

    const levels = validateLevels(csv, isotope);

    await writeFile(`${path}.tmp`, csv, "utf8");
    await rename(`${path}.tmp`, path);

    return { levels, source: "api" };
}

const summary = {
    discovered: isotopes.length,
    imported: 0,
    energyLevels: 0,
    loadedFromCache: 0,
    loadedFromApi: 0,
    noData: 0,
    noDataFromCache: 0,
    noDataFromApi: 0,
    failed: 0
};

const errors = [];
const noDataRecords = [];
let consecutiveTemporaryErrors = 0;

for (const [index, isotope] of isotopes.entries()) {
    const name = `${isotope.symbol}-${isotope.massNumber}`;

    try {
        const result = await loadLevels(isotope);

        consecutiveTemporaryErrors = 0;
        if (result.source.startsWith("no-data-")) {
            summary.noData++;

            if (result.source === "no-data-cache") {
                summary.noDataFromCache++;
            } else {
                summary.noDataFromApi++;
            }

            noDataRecords.push({
                isotope: name,
                source: result.source
            });

            console.log(name + ": no energy level data");

            continue;
        }

        summary.imported++;
        summary.energyLevels += result.levels.length;

        if (result.source === "cache") {
            summary.loadedFromCache++;
        } else {
            summary.loadedFromApi++;
        }

        console.log(
            `[${index + 1}/${isotopes.length}] ` +
            `${name}: ${result.levels.length} levels ` +
            `(${result.source})`
        );
    } catch (error) {
        summary.failed++;

        errors.push({
            isotope: name,
            message: error.message
        });

        console.error(name + ": " + error.message);

        consecutiveTemporaryErrors = isTemporaryError(error)
            ? consecutiveTemporaryErrors + 1
            : 0;

        if (
            error.message.includes("HTTP error: 429") ||
            consecutiveTemporaryErrors >= 3
        ) {
            console.error(
                "Import paused due to API or network problems."
            );

            break;
        }
    }
}

summary.unprocessed =
    summary.discovered - summary.imported - summary.noData - summary.failed;

const reportPath = join(
    DATA_DIRECTORY,
    "import-report-" + selector + ".json"
);

await writeFile(
    reportPath,
    JSON.stringify({
        generatedAt: new Date().toISOString(),
        selector,
        summary,
        noDataRecords,
        errors
    }, null, 2),
    "utf8"
);

console.log("Import report: " + reportPath);

console.log("\nEnergy level import summary:");
console.table(summary);

if (errors.length > 0) {
    console.table(errors.slice(0, 20));
    process.exitCode = 1;
}
