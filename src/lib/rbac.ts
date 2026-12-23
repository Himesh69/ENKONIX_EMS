export type CanonicalRole = 'super_admin' | 'admin' | 'hr' | 'manager' | 'employee';

export type Permission =
  | 'dashboard:view'
  | 'orgchart:view'
  | 'orgchart:edit'
  | 'worklocation:manage'
  | 'shift:manage'
  | 'salary:manage'
  | 'payslip:generate'
  | 'payslip:view_own'
  | 'attendance:view'
  | 'employees:manage'
  | 'users:manage'
  | 'leave:approve'
  | 'leave:request'
  | 'chat:access'
  | 'office_ip:manage'
  | 'device:check'
  | 'chatbot:use'
  | 'faq:manage'
  | 'complaints:manage'
  | 'complaints:submit'
  | 'voting:participate'
  | 'voting:manage'
  | 'ai:view'
  | 'settings:manage'
  | 'admin:setup';

const ROLE_PERMISSIONS: Record<CanonicalRole, readonly Permission[]> = {
  super_admin: [
    'dashboard:view',
    'orgchart:view',
    'orgchart:edit',
    'worklocation:manage',
    'shift:manage',
    'salary:manage',
    'payslip:generate',
    'payslip:view_own',
    'attendance:view',
    'employees:manage',
    'users:manage',
    'leave:approve',
    'leave:request',
    'chat:access',
    'office_ip:manage',
    'device:check',
    'chatbot:use',
    'faq:manage',
    'complaints:manage',
    'complaints:submit',
    'voting:participate',
    'voting:manage',
    'ai:view',
    'settings:manage',
    'admin:setup',
  ],
  admin: [
    'dashboard:view',
    'orgchart:view',
    'orgchart:edit',
    'worklocation:manage',
    'shift:manage',
    'salary:manage',
    'payslip:generate',
    'payslip:view_own',
    'attendance:view',
    'employees:manage',
    'users:manage',
    'leave:approve',
    'leave:request',
    'chat:access',
    'office_ip:manage',
    'device:check',
    'chatbot:use',
    'faq:manage',
    'complaints:manage',
    'complaints:submit',
    'voting:participate',
    'voting:manage',
    'ai:view',
    'settings:manage',
    'admin:setup',
  ],
  hr: [
    'dashboard:view',
    'orgchart:view',
    'orgchart:edit',
    'worklocation:manage',
    'shift:manage',
    'salary:manage',
    'payslip:generate',
    'payslip:view_own',
    'attendance:view',
    'employees:manage',
    'users:manage',
    'leave:approve',
    'leave:request',
    'chat:access',
    'device:check',
    'chatbot:use',
    'faq:manage',
    'complaints:manage',
    'complaints:submit',
    'voting:participate',
    'voting:manage',
    'ai:view',
  ],
  manager: [
    'dashboard:view',
    'orgchart:view',
    'payslip:view_own',
    'attendance:view',
    'leave:approve',
    'leave:request',
    'chat:access',
    'device:check',
    'chatbot:use',
    'complaints:manage',
    'complaints:submit',
    'voting:participate',
    'ai:view',
  ],
  employee: [
    'dashboard:view',
    'orgchart:view',
    'payslip:view_own',
    'attendance:view',
    'leave:request',
    'chat:access',
    'device:check',
    'chatbot:use',
    'complaints:submit',
    'voting:participate',
  ],
};

export const ROUTE_REQUIRED_PERMISSION: Record<string, Permission> = {
  '/': 'dashboard:view',
  '/org-chart': 'orgchart:view',
  '/WorkLocationAssignment': 'worklocation:manage',
  '/ShiftAssign': 'shift:manage',
  '/SalaryForm': 'salary:manage',
  '/GeneratePayslip': 'payslip:generate',
  '/UserPayslip': 'payslip:view_own',
  '/attendance': 'attendance:view',
  '/ManageEmployes': 'employees:manage',
  '/users': 'users:manage',
  '/LeaveApprovalPage': 'leave:approve',
  '/leave-request': 'leave:request',
  '/ChatMeetingPage': 'chat:access',
  '/OfficeIPConfig': 'office_ip:manage',
  '/CheckDevice': 'device:check',
  '/Chatbot': 'chatbot:use',
  '/Faqadmin': 'faq:manage',
  '/complaint-management': 'complaints:manage',
  '/bug-report': 'complaints:submit',
  '/voting': 'voting:participate',
  '/ai-dashboard': 'ai:view',
  '/settings': 'settings:manage',
  '/admin-setup': 'admin:setup',
  '/calendar': 'dashboard:view',
  '/projects': 'dashboard:view',
  '/tasks': 'dashboard:view',
};

export function normalizeRole(
  role?: string | null,
  email?: string | null
): CanonicalRole {
  if (email && email.toLowerCase() === 'hr@enkonix.in') {
    return 'super_admin';
  }
  const r = (role || '').trim().toLowerCase();
  if (r === 'super_admin') return 'super_admin';
  if (r === 'admin') return 'admin';
  if (r === 'hr') return 'hr';
  if (r === 'manager' || r === 'project_manager' || r === 'team_lead') {
    return 'manager';
  }
  return 'employee';
}

export function getPermissionsForRole(
  role?: string | null,
  email?: string | null
): Permission[] {
  const canonical = normalizeRole(role, email);
  return [...ROLE_PERMISSIONS[canonical]];
}

export function hasPermission(
  role: string | undefined | null,
  email: string | undefined | null,
  permission: Permission
): boolean {
  const canonical = normalizeRole(role, email);
  return ROLE_PERMISSIONS[canonical].includes(permission);
}

export function canAccessRoute(
  role: string | undefined | null,
  email: string | undefined | null,
  path: string
): boolean {
  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  const required = ROUTE_REQUIRED_PERMISSION[normalizedPath];
  if (!required) return true;
  return hasPermission(role, email, required);
}
