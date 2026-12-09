import type {
    ValidationIssue,
    ValidationResult
} from "../types/validation.js";

export function isRecord(
    value: unknown
): value is Record<string, unknown> {

    return (
        typeof value === "object" &&
        value !== null &&
        !Array.isArray(value)
    );
}

export function isFiniteNumber(
    value: unknown
): value is number {

    return (
        typeof value === "number" &&
        Number.isFinite(value)
    );
}

export function isNonNegativeInteger(
    value: unknown
): value is number {

    return (
        isFiniteNumber(value) &&
        Number.isSafeInteger(value) &&
        value >= 0
    );
}

export function isPositiveInteger(
    value: unknown
): value is number {

    return (
        isNonNegativeInteger(value) &&
        value > 0
    );
}

export function isNonEmptyString(
    value: unknown
): value is string {

    return (
        typeof value === "string" &&
        value.trim().length > 0
    );
}

export function createValidationResult(
    issues: ValidationIssue[]
): ValidationResult {

    return {
        valid: !issues.some(
            issue => issue.severity === "error"
        ),

        issues: [...issues]
    };
}