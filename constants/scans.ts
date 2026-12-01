export enum ScanStatus {
    Running = 'RUNNING',
    Completed = 'COMPLETED',
}

export enum ScanStatusLabel {
    Running = 'Scanning In Progress',
    Completed = 'Completed',
}

export const SCAN_TEXT = {
    activity: 'Scan Activity',
    start: 'Start new scan',
    emptyHistory:
        'No scans have been run yet. Click "Start New Scan" to begin.',
} as const;
