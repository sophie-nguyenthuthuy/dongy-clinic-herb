import { type Role } from '@dongy/db/client';

/**
 * Pure predicates over a session user — no Next.js / next-auth imports
 * so this module is safely importable from Node-only contexts (tests,
 * scripts, server-only utilities).
 */

export interface SessionUser {
  id: string;
  email: string;
  name?: string;
  roles: ReadonlyArray<{ role: Role; clinicId?: string; supplierId?: string }>;
}

export class AuthError extends Error {
  constructor(
    public readonly status: 401 | 403,
    message: string,
  ) {
    super(message);
    this.name = 'AuthError';
  }
}

export function hasRole(
  user: SessionUser,
  role: Role,
  scope?: { clinicId?: string; supplierId?: string },
): boolean {
  if (user.roles.some((r) => r.role === 'PLATFORM_ADMIN')) return true;
  return user.roles.some((r) => {
    if (r.role !== role) return false;
    if (scope?.clinicId && r.clinicId !== scope.clinicId) return false;
    if (scope?.supplierId && r.supplierId !== scope.supplierId) return false;
    return true;
  });
}

export function hasAnyRole(
  user: SessionUser,
  allowed: ReadonlyArray<Role>,
  scope?: { clinicId?: string; supplierId?: string },
): boolean {
  if (user.roles.some((r) => r.role === 'PLATFORM_ADMIN')) return true;
  return user.roles.some((r) => {
    if (!allowed.includes(r.role)) return false;
    if (scope?.clinicId && r.clinicId !== scope.clinicId) return false;
    if (scope?.supplierId && r.supplierId !== scope.supplierId) return false;
    return true;
  });
}

/** First clinic the user belongs to, if any. */
export function primaryClinicId(user: SessionUser): string | undefined {
  return user.roles.find((r) => r.clinicId)?.clinicId;
}

/** First supplier the user belongs to, if any. */
export function primarySupplierId(user: SessionUser): string | undefined {
  return user.roles.find((r) => r.supplierId)?.supplierId;
}
