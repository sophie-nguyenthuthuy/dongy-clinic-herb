import { describe, expect, it } from 'vitest';

import { hasRole, primaryClinicId, type SessionUser } from './rbac-predicates';

const make = (roles: SessionUser['roles']): SessionUser => ({
  id: 'u1',
  email: 'a@b.c',
  roles,
});

describe('hasRole', () => {
  it('grants any role to PLATFORM_ADMIN', () => {
    const u = make([{ role: 'PLATFORM_ADMIN' }]);
    expect(hasRole(u, 'DOCTOR')).toBe(true);
    expect(hasRole(u, 'SUPPLIER')).toBe(true);
  });

  it('matches scoped role only when scope matches', () => {
    const u = make([{ role: 'DOCTOR', clinicId: 'c1' }]);
    expect(hasRole(u, 'DOCTOR', { clinicId: 'c1' })).toBe(true);
    expect(hasRole(u, 'DOCTOR', { clinicId: 'c2' })).toBe(false);
  });

  it('denies when role is absent', () => {
    const u = make([{ role: 'PATIENT' }]);
    expect(hasRole(u, 'DOCTOR')).toBe(false);
  });
});

describe('primaryClinicId', () => {
  it('returns the first clinic membership', () => {
    const u = make([
      { role: 'PATIENT' },
      { role: 'DOCTOR', clinicId: 'c1' },
      { role: 'CLINIC_ADMIN', clinicId: 'c2' },
    ]);
    expect(primaryClinicId(u)).toBe('c1');
  });

  it('returns undefined for users without clinic membership', () => {
    const u = make([{ role: 'PATIENT' }]);
    expect(primaryClinicId(u)).toBeUndefined();
  });
});
