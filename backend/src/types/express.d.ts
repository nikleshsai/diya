export interface AuthenticatedAdmin {
  id: string;
  email: string;
  fullName: string;
  roleId: string;
  roleName: string;
  permissions: string[];
}

declare global {
  namespace Express {
    interface Request {
      adminUser?: AuthenticatedAdmin;
      accessToken?: string;
      validatedQuery?: unknown;
    }
  }
}
