const LIVE_CHART_API_URL =
    "https://nds.iaea.org/relnsd/v1/data";

export type LiveChartFieldGroup =
    | "ground_states"
    | "levels";

export async function fetchLiveChartData(
    fieldGroup: LiveChartFieldGroup,
    nuclides: string
): Promise<string> {

    const url = new URL(LIVE_CHART_API_URL);

    url.searchParams.set("fields", fieldGroup);
    url.searchParams.set("nuclides", nuclides);

    const response = await fetch(url, {
        method: "GET",
        headers: {
            "User-Agent": "Livechart/1.0"
        },
        signal: AbortSignal.timeout(30000)
    });

    if (!response.ok) {
        throw new Error(
            `LiveChart HTTP error: ${response.status}`
        );
    }

    const csv = await response.text();

    if (csv.trim() === "") {
        throw new Error("LiveChart returned an empty response.");
    }

    if (/^-?\d+$/.test(csv.trim())) {
        throw new Error(
            `LiveChart API error code: ${csv.trim()}`
        );
    }

    if (!csv.trimStart().startsWith("z,n,symbol,")) {
        throw new Error("Unexpected LiveChart response format.");
    }

    return csv;
}