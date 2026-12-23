import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  normalizeRole,
  getPermissionsForRole,
  hasPermission,
  canAccessRoute,
} from '../../src/lib/rbac.ts';

describe('RBAC Role Normalization', () => {
  it('treats hr@enkonix.in as super_admin regardless of role string', () => {
    assert.equal(normalizeRole('employee', 'hr@enkonix.in'), 'super_admin');
    assert.equal(normalizeRole(null, 'HR@ENKONIX.IN'), 'super_admin');
  });

  it('maps manager aliases to manager', () => {
    assert.equal(normalizeRole('manager', 'a@b.com'), 'manager');
    assert.equal(normalizeRole('project_manager', 'a@b.com'), 'manager');
    assert.equal(normalizeRole('team_lead', 'a@b.com'), 'manager');
  });

  it('maps employee aliases and unknown roles to employee', () => {
    assert.equal(normalizeRole('employee', 'a@b.com'), 'employee');
    assert.equal(normalizeRole('developer', 'a@b.com'), 'employee');
    assert.equal(normalizeRole('qa', 'a@b.com'), 'employee');
    assert.equal(normalizeRole('member', 'a@b.com'), 'employee');
    assert.equal(normalizeRole('user', 'a@b.com'), 'employee');
    assert.equal(normalizeRole('', 'a@b.com'), 'employee');
  });
});

describe('RBAC Route Scopes', () => {
  it('grants Admin / Super Admin access to all routes', () => {
    for (const route of [
      '/',
      '/SalaryForm',
      '/GeneratePayslip',
      '/ManageEmployes',
      '/OfficeIPConfig',
      '/settings',
      '/admin-setup',
      '/UserPayslip',
    ]) {
      assert.equal(canAccessRoute('admin', 'admin@enkonix.in', route), true, route);
      assert.equal(canAccessRoute('super_admin', 'sa@enkonix.in', route), true, route);
    }
  });

  it('scopes HR to HR/payroll routes and excludes system settings & OfficeIPConfig', () => {
    assert.equal(canAccessRoute('hr', 'hr2@enkonix.in', '/SalaryForm'), true);
    assert.equal(canAccessRoute('hr', 'hr2@enkonix.in', '/GeneratePayslip'), true);
    assert.equal(canAccessRoute('hr', 'hr2@enkonix.in', '/ManageEmployes'), true);
    assert.equal(canAccessRoute('hr', 'hr2@enkonix.in', '/LeaveApprovalPage'), true);
    assert.equal(canAccessRoute('hr', 'hr2@enkonix.in', '/OfficeIPConfig'), false);
    assert.equal(canAccessRoute('hr', 'hr2@enkonix.in', '/settings'), false);
    assert.equal(canAccessRoute('hr', 'hr2@enkonix.in', '/admin-setup'), false);
  });

  it('scopes Manager to team operations and excludes payroll & employee provisioning', () => {
    assert.equal(canAccessRoute('manager', 'mgr@enkonix.in', '/'), true);
    assert.equal(canAccessRoute('manager', 'mgr@enkonix.in', '/attendance'), true);
    assert.equal(canAccessRoute('manager', 'mgr@enkonix.in', '/LeaveApprovalPage'), true);
    assert.equal(canAccessRoute('manager', 'mgr@enkonix.in', '/UserPayslip'), true);
    assert.equal(canAccessRoute('manager', 'mgr@enkonix.in', '/SalaryForm'), false);
    assert.equal(canAccessRoute('manager', 'mgr@enkonix.in', '/GeneratePayslip'), false);
    assert.equal(canAccessRoute('manager', 'mgr@enkonix.in', '/ManageEmployes'), false);
    assert.equal(canAccessRoute('manager', 'mgr@enkonix.in', '/OfficeIPConfig'), false);
    assert.equal(canAccessRoute('manager', 'mgr@enkonix.in', '/settings'), false);
  });

  it('scopes Employee to self-service routes only', () => {
    for (const allowed of [
      '/',
      '/attendance',
      '/UserPayslip',
      '/ChatMeetingPage',
      '/CheckDevice',
      '/Chatbot',
      '/voting',
      '/org-chart',
      '/leave-request',
      '/bug-report',
    ]) {
      assert.equal(canAccessRoute('employee', 'emp@enkonix.in', allowed), true, allowed);
    }

    for (const denied of [
      '/SalaryForm',
      '/GeneratePayslip',
      '/ManageEmployes',
      '/users',
      '/OfficeIPConfig',
      '/WorkLocationAssignment',
      '/ShiftAssign',
      '/LeaveApprovalPage',
      '/Faqadmin',
      '/complaint-management',
      '/settings',
      '/admin-setup',
    ]) {
      assert.equal(canAccessRoute('employee', 'emp@enkonix.in', denied), false, denied);
    }
  });
});

describe('RBAC Permissions', () => {
  it('returns distinct permission sets per role', () => {
    const empPerms = getPermissionsForRole('employee', 'emp@enkonix.in');
    assert.equal(empPerms.includes('payslip:view_own'), true);
    assert.equal(empPerms.includes('salary:manage'), false);
    assert.equal(hasPermission('manager', 'mgr@enkonix.in', 'leave:approve'), true);
    assert.equal(hasPermission('employee', 'emp@enkonix.in', 'leave:approve'), false);
  });
});
