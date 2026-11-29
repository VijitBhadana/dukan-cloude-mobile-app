// What a product card / sheet shows for each kind of shop — the same texts the website's
// shop-products-section.tsx builds, from the same helper files (copied in this folder).

import type { Product } from '../api/types';
import { effectivePriceUnit, getBookingKind, priceUnitSuffix, type BookingKind, type PriceUnit } from './booking-details';
import { clinicItemType, clinicPriceText, formatClinicDetails, isClinicCloude } from './clinic-details';
import { educationActionLabel, educationPriceText, formatEducationDetails, isEducationCloude } from './education-details';
import { financeActionLabel, financeHighlights, financePriceText, formatFinanceDetails, isFinanceCloude } from './finance-details';
import { conditionLabel } from './item-condition';
import {
  formatPropertyDetails,
  getPropertyType,
  listingForOf,
  propertyHighlights,
  propertyPriceText,
} from './property-details';
import {
  deliveryChargeText,
  formatTransportDetails,
  hasTransportRates,
  hourlyRateText,
  offersService,
  vehicleName,
} from './transport-details';

export type ShopKind = 'PROPERTY' | 'CLINIC' | 'TRANSPORT' | 'EDUCATION' | 'FINANCE' | 'PLAIN';

export type ShopContext = { cloudeSlug?: string | null; categorySlug?: string | null };

export function shopKind({ cloudeSlug, categorySlug }: ShopContext): ShopKind {
  if (getPropertyType(cloudeSlug, categorySlug)) return 'PROPERTY';
  if (getBookingKind(cloudeSlug, categorySlug) === 'TRANSPORT') return 'TRANSPORT';
  if (isClinicCloude(cloudeSlug)) return 'CLINIC';
  if (isEducationCloude(cloudeSlug)) return 'EDUCATION';
  if (isFinanceCloude(cloudeSlug)) return 'FINANCE';
  return 'PLAIN';
}

/** Heading of the shop's catalogue section. */
export const CATALOGUE_TITLE: Record<ShopKind, string> = {
  PROPERTY: 'Properties',
  CLINIC: 'Doctors & medicines',
  TRANSPORT: 'Vehicles & rates',
  EDUCATION: 'Courses, classes & books',
  FINANCE: 'Schemes & services',
  PLAIN: 'Products',
};

export const CATALOGUE_EMPTY: Record<ShopKind, string> = {
  PROPERTY: 'No properties listed yet.',
  CLINIC: 'No doctors or medicines listed yet.',
  TRANSPORT: 'No vehicles listed yet.',
  EDUCATION: 'No courses, classes or books listed yet.',
  FINANCE: 'No schemes listed yet.',
  PLAIN: 'No products listed yet.',
};

export type ProductView = {
  priceText: string;
  /** Second price line (transport: the hourly rate). */
  priceText2?: string;
  /** Small tag on the photo: "For rent", "Second hand", "Doctor"... */
  badge?: string;
  badgeTone?: 'brand' | 'accent' | 'muted';
  /** A few short facts for the card. */
  highlights: string[];
  /** Every detail the seller filled in, for the full sheet. */
  rows: { label: string; value: string }[];
  /** What the buy button will say once ordering arrives (Phase 3). */
  actionLabel: string;
};

function plainPrice(p: Product, bookingKind: BookingKind | null) {
  if (p.priceType === 'CONTACT_FOR_PRICE' || p.price == null) return 'Contact for price';
  const suffix = bookingKind ? priceUnitSuffix(bookingKind, effectivePriceUnit(bookingKind, p.priceUnit)) : '';
  return `₹${Number(p.price).toLocaleString('en-IN')}${suffix ? ` ${suffix}` : ''}`;
}

export function productView(p: Product, ctx: ShopContext): ProductView {
  const kind = shopKind(ctx);
  const bookingKind = getBookingKind(ctx.cloudeSlug, ctx.categorySlug);

  if (kind === 'PROPERTY') {
    const forSale = listingForOf(p.propertyDetails) === 'SALE';
    const address = typeof p.propertyDetails?.address === 'string' ? p.propertyDetails.address : '';
    return {
      priceText: propertyPriceText(p),
      badge: forSale ? 'For sale' : 'For rent',
      badgeTone: forSale ? 'accent' : 'brand',
      highlights: [...propertyHighlights(p.propertyDetails), ...(address ? [address] : [])],
      rows: formatPropertyDetails(p.propertyDetails, effectivePriceUnit('PROPERTY', p.priceUnit) as PriceUnit),
      actionLabel: forSale ? 'Enquire to buy' : 'Rent now',
    };
  }
  if (kind === 'TRANSPORT') {
    const d = p.transportDetails;
    const rates = hasTransportRates(d);
    const delivery = rates && offersService(d, 'DELIVERY') ? deliveryChargeText(d) : undefined;
    const hourly = rates && offersService(d, 'HOURLY') ? hourlyRateText(d) : undefined;
    return {
      priceText: delivery ?? hourly ?? plainPrice(p, bookingKind),
      priceText2: delivery ? hourly : undefined,
      badge: rates ? vehicleName(d) : undefined,
      badgeTone: 'muted',
      highlights: [],
      rows: formatTransportDetails(d),
      actionLabel: 'Book now',
    };
  }
  if (kind === 'CLINIC') {
    const doctor = clinicItemType(p.clinicDetails) === 'DOCTOR';
    return {
      priceText: clinicPriceText(p),
      badge: p.clinicDetails ? (doctor ? 'Doctor' : 'Medicine') : undefined,
      badgeTone: 'brand',
      highlights: [],
      rows: formatClinicDetails(p.clinicDetails),
      actionLabel: doctor ? 'Book appointment' : 'Buy',
    };
  }
  if (kind === 'EDUCATION') {
    return {
      priceText: educationPriceText(p),
      highlights: [],
      rows: formatEducationDetails(p.educationDetails),
      actionLabel: educationActionLabel(p.educationDetails),
    };
  }
  if (kind === 'FINANCE') {
    return {
      priceText: financePriceText(p),
      highlights: financeHighlights(p.financeDetails),
      rows: formatFinanceDetails(p.financeDetails),
      actionLabel: financeActionLabel(p.financeDetails),
    };
  }

  const condition = conditionLabel(p.condition);
  return {
    priceText: plainPrice(p, bookingKind),
    badge: condition ?? (p.isService ? 'Service' : undefined),
    badgeTone: condition ? 'accent' : 'muted',
    highlights: [],
    rows: [],
    actionLabel: bookingKind === 'RENT' ? 'Rent' : bookingKind ? 'Book now' : 'Buy',
  };
}

/** Products with details only the website's forms can edit yet (doctor, medicine, course, loan scheme...). */
export function websiteOnlyProduct(p: Product) {
  return !!(p.clinicDetails || p.educationDetails || p.financeDetails);
}
