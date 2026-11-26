export type Role = 'BUYER' | 'SELLER' | 'DELIVERY' | 'ADMIN';

export type AuthUser = {
  id: string;
  name: string;
  email: string;
  role: Role;
};

/** GET /users/me — the signed-in person's own profile. */
export type Profile = AuthUser & {
  phone?: string | null;
  city?: string | null;
  pincode?: string | null;
  avatarUrl?: string | null;
  isSuspended?: boolean;
  pendingCodWarning?: boolean;
  codStrikeCount?: number;
};
