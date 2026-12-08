const NUMERIC_PATTERN =
    /^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?$/;

export function parseOptionalNumber(
    raw: string | undefined,
    fieldName: string
): number | undefined {
    if (raw === undefined || raw.trim() === "") {
        return undefined;
    }

    const normalized = raw.trim();

    if (!NUMERIC_PATTERN.test(normalized)) {
        throw new Error(
            `Invalid numeric value in ${fieldName}: "${raw}"`
        );
    }

    const value = Number(normalized);

    if (!Number.isFinite(value)) {
        throw new Error(
            `Non-finite numeric value in ${fieldName}: "${raw}"`
        );
    }

    return value;
}

export function parseRequiredNumber(
    raw: string | undefined,
    fieldName: string
): number {
    const value = parseOptionalNumber(raw, fieldName);

    if (value === undefined) {
        throw new Error(
            `Missing required numeric field: ${fieldName}`
        );
    }

    return value;
}