export const PERMISSIONS = {
  // Tasks
  TASKS_CREATE: 'tasks:create',
  TASKS_READ: 'tasks:read',
  TASKS_UPDATE: 'tasks:update',
  TASKS_DELETE: 'tasks:delete',
  // Applications
  APPLICATIONS_CREATE: 'applications:create',
  // Bookings
  BOOKINGS_MANAGE: 'bookings:manage',
  // Admin
  USERS_MANAGE: 'users:manage',
  PAYMENTS_MANAGE: 'payments:manage',
  PAYOUTS_MANAGE: 'payouts:manage',
  RECONCILIATION_MANAGE: 'reconciliation:manage',
  DISPUTES_MANAGE: 'disputes:manage',
  REPORTS_VIEW: 'reports:view',
  CONTENT_MODERATE: 'content:moderate',
  SETTINGS_MANAGE: 'settings:manage',
} as const;

export type Permission = (typeof PERMISSIONS)[keyof typeof PERMISSIONS];

export const ROLE_PERMISSIONS: Record<string, Permission[]> = {
  customer: [PERMISSIONS.TASKS_CREATE, PERMISSIONS.TASKS_READ, PERMISSIONS.TASKS_UPDATE],
  tasker: [PERMISSIONS.TASKS_READ, PERMISSIONS.APPLICATIONS_CREATE],
  admin: Object.values(PERMISSIONS),
  support: [
    PERMISSIONS.TASKS_READ,
    PERMISSIONS.REPORTS_VIEW,
    PERMISSIONS.CONTENT_MODERATE,
  ],
  moderator: [PERMISSIONS.REPORTS_VIEW, PERMISSIONS.CONTENT_MODERATE],
  finance: [
    PERMISSIONS.PAYMENTS_MANAGE,
    PERMISSIONS.PAYOUTS_MANAGE,
    PERMISSIONS.RECONCILIATION_MANAGE,
    PERMISSIONS.REPORTS_VIEW,
  ],
};

export function hasPermission(roles: string[], permission: Permission): boolean {
  return roles.some((role) => ROLE_PERMISSIONS[role]?.includes(permission));
}
