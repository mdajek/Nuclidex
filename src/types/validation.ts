export type ValidationSeverity =
    | "error"
    | "warning";

export interface ValidationIssue {
    severity: ValidationSeverity;
    code: string;
    path: string;
    message: string;
}

export interface ValidationResult {
    valid: boolean;
    issues: ValidationIssue[];
}