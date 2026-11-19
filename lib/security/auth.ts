// ==============================================================================
// DR's Coffee — Admin Authorization & Role Verification
// File: lib/security/auth.ts
// Verifies user sessions against public.admin_roles for role-based access.
// ==============================================================================

import 'server-only';
import { createClient } from '@/lib/supabase/server';
import { getAdminClient } from '@/lib/supabase/admin';
import type { AdminRoleType } from '@/types/database';

export interface AdminUser {
  userId: string;
  email: string | null;
  role: AdminRoleType;
  isActive: boolean;
}

/**
 * Gets the current authenticated admin user and their active role, or null if not authorized.
 */
export async function getCurrentAdmin(): Promise<AdminUser | null> {
  try {
    const supabase = await createClient();
    const {
      data: { user },
      error: userError,
    } = await supabase.auth.getUser();

    if (userError || !user) {
      return null;
    }

    // Query admin role
    const adminClient = getAdminClient();
    const { data: roleRecord, error: roleError } = await adminClient
      .from('admin_roles')
      .select('role, is_active')
      .eq('user_id', user.id)
      .eq('is_active', true)
      .maybeSingle();

    if (roleError || !roleRecord) {
      return null;
    }

    return {
      userId: user.id,
      email: user.email ?? null,
      role: roleRecord.role as AdminRoleType,
      isActive: roleRecord.is_active,
    };
  } catch {
    return null;
  }
}

/**
 * Asserts that the current user has one of the allowed admin roles.
 * Throws an Error if unauthorized.
 */
export async function requireAdmin(
  allowedRoles: AdminRoleType[] = ['super_admin', 'store_manager', 'branch_tablet']
): Promise<AdminUser> {
  const admin = await getCurrentAdmin();
  if (!admin) {
    throw new Error('Unauthorized: Authentication required.');
  }

  if (!allowedRoles.includes(admin.role)) {
    throw new Error(`Forbidden: Role '${admin.role}' does not have sufficient permissions.`);
  }

  return admin;
}
