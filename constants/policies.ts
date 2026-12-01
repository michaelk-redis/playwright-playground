export enum Severity {
    Low = 'LOW',
    Medium = 'MEDIUM',
    High = 'HIGH',
    Critical = 'CRITICAL',
}

export const SEVERITY_LABEL = {
    [Severity.Low]: 'Low',
    [Severity.Medium]: 'Medium',
    [Severity.High]: 'High',
    [Severity.Critical]: 'Critical',
} as const satisfies Record<Severity, string>;

export enum CloudProvider {
    Aws = 'AWS',
    Gcp = 'GCP',
    Azure = 'AZURE',
}

export const POLICIES_HEADING = 'Security Policies';
