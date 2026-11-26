import type { Href } from 'expo-router';
import type { Role } from './auth/types';

/** Where each role lands after login — like the website sending DELIVERY to /delivery. */
export function homeFor(role: Role | null | undefined): Href {
  switch (role) {
    case 'SELLER':
      return '/(seller)/dashboard';
    case 'DELIVERY':
      return '/(delivery)/requests';
    case 'ADMIN':
      return '/admin-on-web';
    default:
      // Buyers — and guests, who can browse without signing in, as on the website.
      return '/(buyer)/home';
  }
}
