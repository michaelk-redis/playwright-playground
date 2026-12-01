export const ENDPOINTS = {
    health: '/api/health',
    login: '/api/login',
    policyConfig: '/api/policy-config',
    scans: '/api/scans',
    scan: (id: string) => `/api/scans/${encodeURIComponent(id)}` as const,
    alerts: '/api/alerts',
    alert: (id: string) => `/api/alerts/${encodeURIComponent(id)}` as const,
    alertComments: (id: string) =>
        `/api/alerts/${encodeURIComponent(id)}/comments` as const,
    resetData: '/api/admin/reset',
} as const;
