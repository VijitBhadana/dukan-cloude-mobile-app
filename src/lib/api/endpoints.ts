// Every backend call the website makes for buyers, sellers and delivery partners
// (frontend/lib/api.ts), minus the admin panel — admin stays on the web.
// The token is attached by the client, so no call takes a `token` argument.
// Response types are filled in as each screen is built (Phase 1 onwards).

import { apiFetch, toQuery } from './client';
import type { AuthUser, Profile, Role } from '../auth/types';
import type {
  Advertisement,
  BuyerOrder,
  CartItem,
  CloudeWithIds,
  MeFlags,
  MyListing,
  ShopOrder,
  FreshItem,
  Job,
  JobDetail,
  ListingDetail,
  ListingSummary,
  Paged,
  Product,
  RemoteCloude,
  WishlistItem,
} from './types';

type Params = Record<string, string | number | boolean | undefined | null>;

/** `refreshToken` comes from the updated backend (mobile-app branch); older servers leave it out. */
export type LoginResponse = { accessToken: string; refreshToken?: string; user: AuthUser };
export type GoogleLoginResponse = LoginResponse & { isNewUser?: boolean };
export type ProfileUpdate = { name?: string; city?: string; pincode?: string; avatarUrl?: string };
export type OrderChannel = 'TAKEAWAY' | 'DELIVERY' | 'DINE_IN' | 'SERVICE' | 'BOOKING';
export type PaymentMethod = 'ONLINE' | 'COD';
export type GlowLevel = 'VIVID' | 'SUBTLE' | 'MINIMAL';

export type RegisterBody = {
  name: string;
  email: string;
  password: string;
  phone?: string;
  role?: Exclude<Role, 'ADMIN'>;
  // Sellers (GST is optional; PAN isn't asked any more — same as the website)
  aadhaar?: string;
  gstin?: string;
  // Delivery partners
  aadhaarImage?: string;
  licenseNumber?: string;
  licenseImage?: string;
  vehicleType?: string;
  vehicleNumber?: string;
  address?: string;
};

export const api = {
  health: () => apiFetch<{ status: string; uptime: number; timestamp: string }>('/health', { anonymous: true }),

  auth: {
    login: (email: string, password: string) =>
      apiFetch<LoginResponse>('/auth/login', { method: 'POST', body: { email, password }, anonymous: true }),
    register: (body: RegisterBody) =>
      apiFetch<{ email: string; message: string }>('/auth/register', { method: 'POST', body, anonymous: true }),
    google: (idToken: string) =>
      apiFetch<GoogleLoginResponse>('/auth/google', { method: 'POST', body: { idToken }, anonymous: true }),
    refresh: (refreshToken: string) =>
      apiFetch<LoginResponse>('/auth/refresh', { method: 'POST', body: { refreshToken }, anonymous: true, noRefresh: true }),
    verifyOtp: (email: string, otp: string) =>
      apiFetch<LoginResponse>('/auth/verify-otp', { method: 'POST', body: { email, otp }, anonymous: true }),
    resendOtp: (email: string) => apiFetch('/auth/resend-otp', { method: 'POST', body: { email }, anonymous: true }),
    forgotPassword: (email: string) =>
      apiFetch<{ message: string }>('/auth/forgot-password', { method: 'POST', body: { email }, anonymous: true }),
    resetPassword: (email: string, otp: string, newPassword: string) =>
      apiFetch<{ message: string }>('/auth/reset-password', {
        method: 'POST',
        body: { email, otp, newPassword },
        anonymous: true,
      }),
  },

  users: {
    me: () => apiFetch<Profile & MeFlags>('/users/me'),
    updateMe: (body: ProfileUpdate) => apiFetch<Profile>('/users/me', { method: 'PATCH', body }),
    ackWarning: () => apiFetch('/users/me/ack-warning', { method: 'POST' }),
  },

  uploads: {
    /** A resized photo (data URL) → public Supabase Storage URL. */
    image: (folder: 'avatars', dataUrl: string) =>
      apiFetch<{ url: string }>('/uploads/image', { method: 'POST', body: { folder, dataUrl } }),
  },

  devices: {
    register: (token: string, platform: 'android' | 'ios') =>
      apiFetch('/devices', { method: 'POST', body: { token, platform } }),
    remove: (token: string) => apiFetch('/devices/remove', { method: 'POST', body: { token } }),
  },

  settings: {
    theme: () => apiFetch<{ brandColor: string | null; glow: GlowLevel }>('/settings/theme', { anonymous: true }),
  },

  cloudes: {
    list: () => apiFetch<RemoteCloude[]>('/cloudes', { anonymous: true }),
    bySlug: (slug: string) => apiFetch<CloudeWithIds>(`/cloudes/${slug}`, { anonymous: true }),
  },

  listings: {
    /** Live shops; filters: cloudeSlug, categorySlug, q (title), min/maxPrice, near (city, pincode, lat, lng). */
    list: (params: Params = {}) => apiFetch<Paged<ListingSummary>>(`/listings${toQuery(params)}`, { anonymous: true }),
    byId: (id: string) => apiFetch<ListingDetail>(`/listings/${id}`, { anonymous: true }),
    /** Home "Fresh listings near you" — best-rated shops, services and jobs in the area. */
    fresh: (near: Params = {}, limit = 8) =>
      apiFetch<FreshItem[]>(`/listings/fresh${toQuery({ ...near, limit })}`, { anonymous: true }),
    create: (body: unknown) => apiFetch<ListingSummary>('/listings', { method: 'POST', body }),
    mine: () => apiFetch<MyListing[]>('/listings/mine'),
    remove: (id: string) => apiFetch(`/listings/${id}`, { method: 'DELETE' }),
    removeAllMine: () => apiFetch('/listings/mine', { method: 'DELETE' }),
  },

  products: {
    listForShop: (listingId: string) => apiFetch<Product[]>(`/listings/${listingId}/products`, { anonymous: true }),
    create: (listingId: string, body: unknown) => apiFetch<Product>(`/listings/${listingId}/products`, { method: 'POST', body }),
    update: (id: string, body: unknown) => apiFetch<Product>(`/products/${id}`, { method: 'PATCH', body }),
    remove: (id: string) => apiFetch(`/products/${id}`, { method: 'DELETE' }),
    removeAllForShop: (listingId: string) => apiFetch(`/listings/${listingId}/products`, { method: 'DELETE' }),
  },

  jobs: {
    list: (params: Params = {}) => apiFetch<Paged<Job>>(`/jobs${toQuery(params)}`, { anonymous: true }),
    byId: (id: string) => apiFetch<JobDetail>(`/jobs/${id}`, { anonymous: true }),
    create: (body: unknown) => apiFetch('/jobs', { method: 'POST', body }),
    mine: () => apiFetch('/jobs/mine'),
    remove: (id: string) => apiFetch(`/jobs/${id}`, { method: 'DELETE' }),
    removeAllMine: () => apiFetch('/jobs/mine', { method: 'DELETE' }),
    myApplications: () => apiFetch('/jobs/applications/mine'),
    apply: (jobId: string, body: unknown) => apiFetch(`/jobs/${jobId}/apply`, { method: 'POST', body }),
    applications: (jobId: string) => apiFetch(`/jobs/${jobId}/applications`),
    resume: (applicationId: string) =>
      apiFetch<{ fileName: string; dataUrl: string }>(`/jobs/applications/${applicationId}/resume`),
    scheduleInterview: (applicationId: string, body: { interviewAt: string; interviewDetails?: string }) =>
      apiFetch(`/jobs/applications/${applicationId}/schedule-interview`, { method: 'POST', body }),
    reject: (applicationId: string) => apiFetch(`/jobs/applications/${applicationId}/reject`, { method: 'POST' }),
  },

  finance: {
    apply: (productId: string, body: unknown) => apiFetch(`/finance/products/${productId}/apply`, { method: 'POST', body }),
    myApplications: () => apiFetch('/finance/applications/mine'),
    shopApplications: (listingId: string) => apiFetch(`/finance/shops/${listingId}/applications`),
    document: (documentId: string) =>
      apiFetch<{ fileName: string; label: string; dataUrl: string }>(`/finance/documents/${documentId}`),
    decide: (
      applicationId: string,
      body: {
        status: 'UNDER_REVIEW' | 'APPROVED' | 'REJECTED';
        note?: string;
        approvedAmount?: number;
        approvedRate?: number;
        approvedTenure?: number;
      },
    ) => apiFetch(`/finance/applications/${applicationId}/decision`, { method: 'POST', body }),
  },

  messages: {
    start: (listingId: string) => apiFetch('/messages/conversations', { method: 'POST', body: { listingId } }),
    /** Job chat — candidate ↔ recruiter. The recruiter passes the applicant's id. */
    startForJob: (jobId: string, candidateId?: string) =>
      apiFetch('/messages/job-conversations', { method: 'POST', body: { jobId, candidateId } }),
    myConversations: () => apiFetch('/messages/conversations'),
    unreadCount: () => apiFetch('/messages/unread-count'),
    list: (conversationId: string) => apiFetch(`/messages/conversations/${conversationId}`),
    send: (conversationId: string, content: string) =>
      apiFetch(`/messages/conversations/${conversationId}`, { method: 'POST', body: { content } }),
  },

  cart: {
    list: () => apiFetch<CartItem[]>('/cart'),
    add: (productId: string, quantity = 1, bookingDetails?: Record<string, unknown>) =>
      apiFetch(`/cart/${productId}`, { method: 'POST', body: { quantity, ...(bookingDetails ? { bookingDetails } : {}) } }),
    setQuantity: (productId: string, quantity: number) =>
      apiFetch(`/cart/${productId}`, { method: 'PATCH', body: { quantity } }),
    remove: (productId: string) => apiFetch(`/cart/${productId}`, { method: 'DELETE' }),
  },

  orders: {
    checkout: (body: {
      channel: OrderChannel;
      pickupEtaMinutes?: number;
      address?: string;
      note?: string;
      paymentMethod: PaymentMethod;
    }) => apiFetch('/orders/checkout', { method: 'POST', body }),
    mine: () => apiFetch<BuyerOrder[]>('/orders/mine'),
    receive: (orderId: string) => apiFetch(`/orders/${orderId}/receive`, { method: 'POST' }),
    /** Rate the shop a received order came from (1–5 stars); rating again updates it. */
    rate: (orderId: string, body: { rating: number; comment?: string }) =>
      apiFetch(`/reviews/order/${orderId}`, { method: 'POST', body }),
    shopOrders: (listingId: string) => apiFetch<ShopOrder[]>(`/orders/shop/${listingId}`),
    markNoShow: (orderId: string) => apiFetch(`/orders/${orderId}/no-show`, { method: 'POST' }),
  },

  delivery: {
    profile: () => apiFetch('/delivery/profile'),
    setLocation: (body: { city: string; pincode?: string; lat?: number; lng?: number }) =>
      apiFetch('/delivery/location', { method: 'PUT', body }),
    requests: () => apiFetch('/delivery/requests'),
    mine: () => apiFetch('/delivery/orders'),
    accept: (orderId: string) => apiFetch(`/delivery/orders/${orderId}/accept`, { method: 'POST' }),
    reject: (orderId: string) => apiFetch(`/delivery/orders/${orderId}/reject`, { method: 'POST' }),
    pickedUp: (orderId: string) => apiFetch(`/delivery/orders/${orderId}/picked-up`, { method: 'POST' }),
    delivered: (orderId: string) => apiFetch(`/delivery/orders/${orderId}/delivered`, { method: 'POST' }),
  },

  notifications: {
    list: () => apiFetch('/notifications'),
    unreadCount: () => apiFetch('/notifications/unread-count'),
  },

  advertisements: {
    /** Running ads this buyer / seller hasn't closed yet. */
    pending: () => apiFetch<Advertisement[]>('/advertisements/pending'),
    markSeen: (ids: string[]) => apiFetch('/advertisements/seen', { method: 'POST', body: { ids } }),
  },

  /** Saved shops (the backend's wishlist; the website shows a heart but doesn't list them yet). */
  wishlist: {
    mine: () => apiFetch<WishlistItem[]>('/wishlist'),
    add: (listingId: string) => apiFetch(`/wishlist/${listingId}`, { method: 'POST' }),
    remove: (listingId: string) => apiFetch(`/wishlist/${listingId}`, { method: 'DELETE' }),
  },

  geo: {
    /** Coordinates → colony, city, pincode (Ola Maps on the backend; 503 when it can't). */
    reverse: (lat: number, lng: number) =>
      apiFetch<{ city: string | null; area: string | null; pincode: string | null }>(
        `/geo/reverse${toQuery({ lat: lat.toFixed(5), lng: lng.toFixed(5) })}`,
        { anonymous: true },
      ),
  },
};
