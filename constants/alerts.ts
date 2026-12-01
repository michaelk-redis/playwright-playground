export enum AlertStatus {
    Open = 'OPEN',
    InProgress = 'IN_PROGRESS',
    RemediationInProgress = 'REMEDIATION_IN_PROGRESS',
    AwaitingUserVerification = 'REMEDIATED_WAITING_FOR_CUSTOMER',
    Resolved = 'RESOLVED',
    Reopened = 'REOPEN',
}

export enum AlertStatusLabel {
    Open = 'Open',
    InProgress = 'In Progress',
    RemediationInProgress = 'Remediation In Progress',
    AwaitingUserVerification = 'Awaiting User Verification',
    Resolved = 'Resolved',
    Reopened = 'Reopened',
}

export enum AlertAssignee {
    Admin = 'Admin',
    SecurityAnalyst = 'Security Analyst',
    DataOwner = 'Data Owner',
    Unassigned = 'Unassigned',
}

export enum RemediationOrigin {
    Auto = 'AUTO',
    Manual = 'MANUAL',
    None = 'NONE',
}

export const ALERT_TEXT = {
    empty: 'No alerts found. Run a scan to detect security issues.',
    list: 'Alerts list',
    changeStatus: 'Change alert status',
    assign: 'Assign alert',
    remediationNote: 'Remediation note',
    remediate: 'Remediate',
    commentMessage: 'Comment message',
    postComment: 'Post comment',
    autoRemediateOn: 'ON',
    autoRemediateOff: 'OFF',
} as const;

export const REMEDIATION_NOTE =
    'Reviewed the alert and applied the required fix.';
export const REMEDIATION_VERIFICATION_COMMENT =
    'Remediation verified successfully and issue is resolved';
