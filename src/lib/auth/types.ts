export type Role = 'BUYER' | 'SELLER' | 'DELIVERY' | 'ADMIN';

export type AuthUser = {
  id: string;
  name: string;
  email: string;
  role: Role;
};
