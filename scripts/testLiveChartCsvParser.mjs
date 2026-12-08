import { readFile } from "node:fs/promises";
import assert from "node:assert/strict";
import { parseLiveChartCsv } from "../dist/importers/livechart/liveChartCsvParser.js";

async function main() {
    try {
        const groundCsv = await readFile(
            "data/raw/livechart/135xe_ground_states.csv",
            "utf8"
        );

        const levelsCsv = await readFile(
            "data/raw/livechart/135xe_levels.csv",
            "utf8"
        );

        const groundRows = parseLiveChartCsv(groundCsv);
        const levelRows = parseLiveChartCsv(levelsCsv);

        console.log("Ground state records:", groundRows.length);
        console.log("Energy level records:", levelRows.length);

        const isomer = levelRows.find(row => row.idx === "2");

        assert.equal(groundRows.length, 1);
        assert.equal(levelRows.length, 38);

        assert.ok(isomer);
        assert.equal(isomer.energy, "526.551");
        assert.equal(isomer.unc_hl, "5");
        assert.equal(isomer.unc_hls, "3");

        assert.equal(groundRows[0].radius, "");
        assert.equal(groundRows[0].energy, "0");

        assert.throws(() => parseLiveChartCsv("z,z\n54,54"));
        assert.throws(() => parseLiveChartCsv("z,n\n54"));

        console.log("\nIsomer record:");
        console.log(isomer);

        console.log("\nAll CSV parser tests passed.");

    } catch (error) {
        console.error("CSV parser test failed:");
        console.error(error);

        process.exitCode = 1;
    }
}

main();