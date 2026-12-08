import { fetchLiveChartData } from "../dist/importers/livechart/liveChartClient.js";

async function main() {
    try {
        console.log("Fetching LiveChart data...");

        const csv = await fetchLiveChartData(
            "ground_states",
            "135xe"
        );

        console.log("Data fetched successfully.");
        console.log(csv);

    } catch (error) {
        console.error("LiveChart test failed:");
        console.error(error);

        process.exitCode = 1;
    }
}

main();