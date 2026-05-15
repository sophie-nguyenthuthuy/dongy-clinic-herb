import { type Role } from '@dongy/db/client';

import { auth } from './auth';
import { AuthError, hasAnyRole, type SessionUser } from './rbac-predicates';

export {
  AuthError,
  hasRole,
  hasAnyRole,
  primaryClinicId,
  primarySupplierId,
  type SessionUser,
} from './rbac-predicates';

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
  if (!hasAnyRole(user, allowed, scope)) {
    throw new AuthError(403, `Role required: ${allowed.join(' | ')}`);
  }
  return user;
}
