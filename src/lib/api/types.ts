// Response shapes of the backend calls the buyer-browsing screens use (Phase 2).
// Same fields as the website reads (frontend/lib/api.ts and the pages that call it).

import type { BookingDetails } from '../domain/booking-details';
import type { ClinicDetails } from '../domain/clinic-details';
import type { EducationDetails } from '../domain/education-details';
import type { FinanceDetails } from '../domain/finance-details';
import type { Job } from '../domain/jobs';
import type { PropertyDetails } from '../domain/property-details';
import type { TransportDetails } from '../domain/transport-details';

/** Average stars from buyers who received an order, and how many rated. */
export type Rating = { avg: number | null; count: number };

export type PriceType = 'FIXED' | 'CONTACT_FOR_PRICE';

/** A shop row of GET /listings (the Cloude page and search). */
export type ListingSummary = {
  id: string;
  title: string;
  shopName: string | null;
  description: string | null;
  price: string | null;
  priceType: PriceType;
  city: string | null;
  pincode: string | null;
  latitude: number | null;
  longitude: number | null;
  coverImageUrl: string | null;
  status: string;
  createdAt: string;
  sellerId: string;
  cloude: { name: string; slug: string } | null;
  /** Missing on wishlist rows (the backend doesn't include it there). */
  category?: { name: string; slug: string } | null;
  seller?: { id: string; name: string; isEmailVerified?: boolean; isPhoneVerified?: boolean };
  rating?: Rating;
};

export type Paged<T> = { items: T[]; total: number; page: number; pageSize: number };

/** A product or service on a shop page. Each Cloude adds its own details block. */
export type Product = {
  id: string;
  name: string;
  description: string | null;
  price: string | null;
  priceType: PriceType;
  imageUrl: string | null;
  isService?: boolean;
  priceUnit?: string | null;
  condition?: 'USED' | 'REFURBISHED' | null;
  propertyDetails?: PropertyDetails | null;
  clinicDetails?: ClinicDetails | null;
  transportDetails?: TransportDetails | null;
  educationDetails?: EducationDetails | null;
  financeDetails?: FinanceDetails | null;
};

/** GET /listings/:id — the shop with its products. */
export type ListingDetail = ListingSummary & {
  seller: { id: string; name: string; avatarUrl: string | null; city: string | null; createdAt: string };
  products: Product[];
};

/** A live shop with its newest products/services — part of GET /listings/fresh. */
export type LiveShop = {
  id: string;
  title: string;
  shopName: string | null;
  description: string | null;
  city: string | null;
  coverImageUrl: string | null;
  createdAt: string;
  cloude: { name: string; slug: string };
  category: { name: string; slug: string };
  _count: { products: number };
  products: {
    id: string;
    name: string;
    price: string | null;
    priceType: PriceType;
    priceUnit: string | null;
    imageUrl: string | null;
    isService: boolean;
    condition?: string | null;
  }[];
};

/** An open job in the fresh feed, rated by the company (recruiter) that posted it. */
export type FreshJob = {
  id: string;
  title: string;
  companyName: string;
  location: string | null;
  workMode: 'ONSITE' | 'REMOTE' | 'HYBRID';
  jobType: string;
  salaryMin: number | null;
  salaryMax: number | null;
  salaryPeriod: 'MONTHLY' | 'YEARLY';
  experience: string | null;
  createdAt: string;
  category: { name: string; slug: string; cloude: { name: string; slug: string } };
};

export type FreshItem = ({ kind: 'shop' } & LiveShop & { rating: Rating }) | ({ kind: 'job' } & FreshJob & { rating: Rating });

/** GET /jobs/:id adds the Cloude to the category. */
export type JobDetail = Omit<Job, 'category'> & {
  category: { id: string; name: string; slug: string; cloude?: { name: string; slug: string } };
};

/** A shop or service the admin promotes — shown to buyers once until they close it. */
export type Advertisement = {
  id: string;
  kind: 'SHOP' | 'SERVICE';
  name: string;
  description: string | null;
  imageUrl: string;
  linkUrl: string | null;
  createdAt: string;
};

/** A row of GET /wishlist — the saved shop comes along. */
export type WishlistItem = {
  id: string;
  listingId: string;
  createdAt: string;
  listing: ListingSummary;
};

/** A row of GET /cloudes (the admin-managed catalogue). */
export type RemoteCloude = {
  name: string;
  slug: string;
  description: string | null;
  icon: string | null;
  sortOrder: number;
  categories: { name: string; slug: string }[];
};

// ---- Phase 3: cart, orders, the seller's shops -------------------------------------------

/** A row of GET /cart (website: lib/cart-context.tsx CartItem). */
export type CartItem = {
  id: string;
  productId: string;
  quantity: number;
  /** Booking / rental / property / transport items — what the buyer asked for (dates, guests...). */
  bookingDetails?: BookingDetails | null;
  product: {
    id: string;
    name: string;
    price: string | null;
    priceType: PriceType;
    imageUrl: string | null;
    isService: boolean;
    priceUnit?: string | null;
    condition?: string | null;
    propertyDetails?: PropertyDetails | null;
    transportDetails?: TransportDetails | null;
    listing: {
      id: string;
      shopName: string | null;
      title: string;
      sellerId: string;
      cloude?: { id: string; slug: string; name: string } | null;
      category?: { slug: string; name: string } | null;
    };
  };
};

export type OrderChannel = 'TAKEAWAY' | 'DELIVERY' | 'DINE_IN' | 'SERVICE' | 'BOOKING';
export type OrderStatus = 'PENDING' | 'COMPLETED' | 'NO_SHOW';

export type OrderItem = {
  id: string;
  productName: string;
  unitPrice: string;
  quantity: number;
  bookingDetails?: BookingDetails | null;
};

/** The delivery fields every order row carries (null for non-delivery orders). */
export type OrderDelivery = {
  deliveryStatus: 'SEARCHING' | 'ASSIGNED' | 'PICKED_UP' | 'DELIVERED' | null;
  deliveryPartner: {
    name: string;
    phone: string | null;
    vehicleType: string | null;
    vehicleNumber: string | null;
    licenseNumber: string | null;
  } | null;
  deliveryAcceptedAt: string | null;
  pickedUpAt: string | null;
  deliveredAt: string | null;
};

/** GET /orders/mine (website: bucket-list page Order). */
export type BuyerOrder = {
  id: string;
  channel: OrderChannel;
  pickupEta: string | null;
  address: string | null;
  note: string | null;
  paymentMethod: 'ONLINE' | 'COD';
  paymentStatus: 'PENDING' | 'PAID';
  status: OrderStatus;
  totalAmount: string;
  createdAt: string;
  items: OrderItem[];
  /** Null once the seller deletes the shop; shopName is kept from order time. */
  listing: { id: string; shopName: string | null; title: string } | null;
  shopName: string | null;
  /** The buyer's own 1–5 rating of this order's shop. */
  myRating: number | null;
} & OrderDelivery;

/** GET /orders/shop/:listingId (website: shop-orders-section.tsx Order). */
export type ShopOrder = {
  id: string;
  channel: OrderChannel;
  pickupEta: string | null;
  address: string | null;
  note: string | null;
  paymentMethod: 'ONLINE' | 'COD';
  status: OrderStatus;
  totalAmount: string;
  createdAt: string;
  items: OrderItem[];
} & OrderDelivery;

/** GET /listings/mine — the seller's own shops (any status). */
export type MyListing = ListingSummary & { _count: { products: number } };

/** GET /cloudes/:slug — with ids, which creating a shop needs. */
export type CloudeWithIds = {
  id: string;
  name: string;
  slug: string;
  categories: { id: string; name: string; slug: string }[];
};

/** GET /users/me as the cart / checkout reads it. */
export type MeFlags = { isSuspended?: boolean; pendingCodWarning?: boolean; codStrikeCount?: number };

export type { BookingDetails, Job };
