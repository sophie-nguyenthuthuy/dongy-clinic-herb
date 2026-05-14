import { type Role } from '@dongy/db/client';

import { auth } from './auth';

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

export async function requireUser(): Promise<SessionUser> {
  const session = await auth();
  if (!session?.user?.id) {
    throw new AuthError(401, 'Authentication required');
  }
  return session.user as SessionUser;
}

/**
 * Require that the current user holds *any* of the given roles. If
 * `clinicId` / `supplierId` is provided, the role must be scoped to that
 * tenant (or be a PLATFORM_ADMIN, which is global).
 */
export async function requireRole(
  allowed: ReadonlyArray<Role>,
  scope?: { clinicId?: string; supplierId?: string },
): Promise<SessionUser> {
  const user = await requireUser();

  const hasGlobalAdmin = user.roles.some((r) => r.role === 'PLATFORM_ADMIN');
  if (hasGlobalAdmin) return user;

  const ok = user.roles.some((r) => {
    if (!allowed.includes(r.role)) return false;
    if (scope?.clinicId && r.clinicId !== scope.clinicId) return false;
    if (scope?.supplierId && r.supplierId !== scope.supplierId) return false;
    return true;
  });

  if (!ok) {
    throw new AuthError(403, `Role required: ${allowed.join(' | ')}`);
  }
  return user;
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

/** First clinic the user belongs to, if any. */
export function primaryClinicId(user: SessionUser): string | undefined {
  return user.roles.find((r) => r.clinicId)?.clinicId;
}

/** First supplier the user belongs to, if any. */
export function primarySupplierId(user: SessionUser): string | undefined {
  return user.roles.find((r) => r.supplierId)?.supplierId;
}
