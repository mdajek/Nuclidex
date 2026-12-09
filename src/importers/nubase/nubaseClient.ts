export const NUBASE_VERSION = "2026";

export const NUBASE_URL =
    "https://amdc.impcas.ac.cn/masstables/Ame2026/nubase.mas26";

export async function fetchNubaseData(): Promise<string> {
    const response = await fetch(NUBASE_URL, {
        method: "GET",
        signal: AbortSignal.timeout(60000)
    });

    if (!response.ok) {
        throw new Error(
            `NUBASE HTTP error: ${response.status}`
        );
    }

    const text = await response.text();

    if (!text.trim()) {
        throw new Error("Empty NUBASE response.");
    }

    if (!text.includes("# NUBASE2026 citation:")) {
        throw new Error("Unexpected NUBASE file format.");
    }

    return text;
}