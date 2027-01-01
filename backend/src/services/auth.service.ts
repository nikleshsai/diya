import { createClient } from '@supabase/supabase-js';
import { env } from '../config/env';
import { getSupabaseAdminClient } from '../config/supabase';
import { AppError } from '../middleware/error.middleware';
import type { AuthenticatedAdmin } from '../types/express';

interface ProfileWithRoleRow {
  id: string;
  email: string;
  full_name: string;
  role_id: string;
  is_active: boolean;
  admin_roles:
    | { name: string; permissions: unknown }
    | Array<{ name: string; permissions: unknown }>
    | null;
}

function createAuthClient() {
  const key = env.SUPABASE_ANON_KEY || env.SUPABASE_SERVICE_ROLE_KEY;
  if (!env.SUPABASE_URL || !key) {
    throw new AppError(
      'Supabase Auth is not configured. Set SUPABASE_URL and SUPABASE_ANON_KEY.',
      503,
      'SUPABASE_NOT_CONFIGURED'
    );
  }
  return createClient(env.SUPABASE_URL, key, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
  });
}

export async function verifyAdminAccessToken(token: string): Promise<AuthenticatedAdmin> {
  const supabase = getSupabaseAdminClient();
  const { data: userData, error: userError } = await supabase.auth.getUser(token);

  if (userError || !userData.user) {
    throw new AppError('Invalid or expired authentication token.', 401, 'UNAUTHORIZED');
  }

  const { data: profile, error: profileError } = await supabase
    .from('profiles')
    .select('id, email, full_name, role_id, is_active, admin_roles(name, permissions)')
    .eq('id', userData.user.id)
    .maybeSingle<ProfileWithRoleRow>();

  if (profileError) {
    throw new AppError('Failed to verify admin profile.', 500, 'AUTH_PROFILE_LOOKUP_FAILED');
  }

  if (!profile || !profile.is_active) {
    throw new AppError('Admin account is inactive or not authorised.', 403, 'FORBIDDEN');
  }

  const roleObj = Array.isArray(profile.admin_roles)
    ? profile.admin_roles[0]
    : profile.admin_roles;

  if (!roleObj) {
    throw new AppError('Admin role configuration is missing.', 403, 'FORBIDDEN');
  }

  const permissions = Array.isArray(roleObj.permissions)
    ? roleObj.permissions.filter((p): p is string => typeof p === 'string')
    : [];

  return {
    id: profile.id,
    email: profile.email,
    fullName: profile.full_name,
    roleId: profile.role_id,
    roleName: roleObj.name,
    permissions,
  };
}

export async function loginAdmin(email: string, password: string) {
  const authClient = createAuthClient();
  const { data, error } = await authClient.auth.signInWithPassword({ email, password });

  if (error || !data.session || !data.user) {
    throw new AppError('Invalid email or password.', 401, 'INVALID_CREDENTIALS');
  }

  const admin = await verifyAdminAccessToken(data.session.access_token);

  return {
    accessToken: data.session.access_token,
    refreshToken: data.session.refresh_token,
    expiresAt: data.session.expires_at,
    admin,
  };
}

export async function logoutAdmin(token: string): Promise<void> {
  const supabase = getSupabaseAdminClient();
  const { data } = await supabase.auth.getUser(token);
  if (data.user) {
    await supabase.auth.admin.signOut(token);
  }
}
