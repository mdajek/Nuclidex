import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { fetchLiveChartData } from "../dist/importers/livechart/liveChartClient.js";

const OUTPUT_DIRECTORY = "data/raw/livechart";
const NUCLIDE = "135xe";

const FIELD_GROUPS = [
    "ground_states",
    "levels"
];

async function main() {
    try {
        await mkdir(OUTPUT_DIRECTORY, {
            recursive: true
        });

        for (const fieldGroup of FIELD_GROUPS) {
            console.log(`Fetching ${NUCLIDE}: ${fieldGroup}...`);

            const csv = await fetchLiveChartData(
                fieldGroup,
                NUCLIDE
            );

            const fileName = `${NUCLIDE}_${fieldGroup}.csv`;
            const filePath = join(OUTPUT_DIRECTORY, fileName);

            await writeFile(filePath, csv, "utf8");

            console.log(`Saved: ${filePath}`);
        }

        console.log("LiveChart import completed successfully.");

    } catch (error) {
        console.error("LiveChart import failed:");
        console.error(error);

        process.exitCode = 1;
    }
}

main();