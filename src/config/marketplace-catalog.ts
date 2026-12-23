import type { LucideIcon } from 'lucide-react';
import {
  Home,
  Wrench,
  ShoppingBag,
  Truck,
  Laptop,
  Calendar,
  Layers,
} from 'lucide-react';

export interface MarketplaceCategoryService {
  name: string;
  slug: string;
  description: string;
  startingPriceKobo: number;
  startingPriceDisplay: string;
  isPopular?: boolean;
}

export interface MarketplaceCategoryConfig {
  id: string;
  slug: string;
  name: string;
  shortName: string;
  description: string;
  icon: LucideIcon;
  iconName: string;
  cardImage: string;
  heroImage: string;
  image: string;
  accentColor: string;
  badge: string;
  demandBadge: string;
  startingPriceKobo: number;
  defaultStartingPrice: number;
  startingPriceDisplay: string;
  popularSubServices: string[];
  subServices: string[];
  services: MarketplaceCategoryService[];
}

export const MARKETPLACE_CATALOG: MarketplaceCategoryConfig[] = [
  {
    id: 'home-domestic',
    slug: 'home-domestic',
    name: 'Home & Domestic Services',
    shortName: 'Home Help',
    description:
      'Verified domestic assistance, post-construction cleaning, laundry, fumigation, and private chef services in Lagos.',
    icon: Home,
    iconName: 'Home',
    cardImage:
      'https://images.unsplash.com/photo-1581578731548-c64695cc6952?q=80&w=1200&auto=format&fit=crop',
    heroImage:
      'https://images.unsplash.com/photo-1527515637462-cff94eecc1ac?q=80&w=1600&auto=format&fit=crop',
    image:
      'https://images.unsplash.com/photo-1581578731548-c64695cc6952?q=80&w=1200&auto=format&fit=crop',
    accentColor: '#087F5B',
    badge: 'High Demand',
    demandBadge: 'High Demand',
    startingPriceKobo: 1500000, // ₦15,000
    defaultStartingPrice: 1500000,
    startingPriceDisplay: '₦15,000',
    popularSubServices: [
      'Deep Cleaning',
      'Move-In/Move-Out Cleaning',
      'Laundry & Ironing',
      'Home Cooking & Meal Prep',
      'Fumigation & Pest Control',
    ],
    subServices: [
      'Deep Cleaning',
      'Move-In/Move-Out Cleaning',
      'Laundry & Ironing',
      'Home Cooking & Meal Prep',
      'Fumigation & Pest Control',
    ],
    services: [
      {
        name: 'Deep House & Post-Tenancy Cleaning',
        slug: 'deep-house-cleaning',
        description: 'Comprehensive scrubbing, sanitization, and dust clearance for flats and duplexes.',
        startingPriceKobo: 1500000,
        startingPriceDisplay: '₦15,000',
        isPopular: true,
      },
      {
        name: 'Move-in Fumigation & Pest Treatment',
        slug: 'move-in-fumigation',
        description: 'Safety-first pest elimination using odorless, approved agents for homes and offices.',
        startingPriceKobo: 2000000,
        startingPriceDisplay: '₦20,000',
      },
      {
        name: 'Laundry, Ironing & Wardrobe Organizing',
        slug: 'laundry-wardrobe-organizing',
        description: 'Careful wash, starching, steam pressing, and color-coded wardrobe setup.',
        startingPriceKobo: 1000000,
        startingPriceDisplay: '₦10,000',
      },
    ],
  },
  {
    id: 'repairs-maintenance',
    slug: 'repairs-maintenance',
    name: 'Repairs & Maintenance',
    shortName: 'Handyman',
    description:
      'Certified technicians for generator repair, inverter setups, AC gas refill, plumbing, and electrical diagnosis.',
    icon: Wrench,
    iconName: 'Wrench',
    cardImage:
      'https://images.unsplash.com/photo-1621905251189-08b45d6a269e?q=80&w=1200&auto=format&fit=crop',
    heroImage:
      'https://images.unsplash.com/photo-1581092160607-ee22621dd758?q=80&w=1600&auto=format&fit=crop',
    image:
      'https://images.unsplash.com/photo-1621905251189-08b45d6a269e?q=80&w=1200&auto=format&fit=crop',
    accentColor: '#F4A340',
    badge: 'Certified Only',
    demandBadge: 'Certified Only',
    startingPriceKobo: 2000000, // ₦20,000
    defaultStartingPrice: 2000000,
    startingPriceDisplay: '₦20,000',
    popularSubServices: [
      'AC Servicing & Gas Refill',
      'Generator Servicing',
      'Inverter & Solar Diagnostics',
      'Plumbing & Pumping Machine',
      'Electrical Fault Finding',
    ],
    subServices: [
      'AC Servicing & Gas Refill',
      'Generator Servicing',
      'Inverter & Solar Diagnostics',
      'Plumbing & Pumping Machine',
      'Electrical Fault Finding',
    ],
    services: [
      {
        name: 'Inverter & Battery Bank Diagnosis',
        slug: 'inverter-battery-diagnosis',
        description: 'Load testing, circuit breaker checks, and battery equalization to restore reliable power.',
        startingPriceKobo: 2500000,
        startingPriceDisplay: '₦25,000',
        isPopular: true,
      },
      {
        name: 'Generator Routine Servicing & Carburetor Tune',
        slug: 'generator-routine-servicing',
        description: 'Oil flushing, filter replacement, spark plug tuning, and governor calibration.',
        startingPriceKobo: 1800000,
        startingPriceDisplay: '₦18,000',
        isPopular: true,
      },
      {
        name: 'AC Gas Refill & Deep Coil Flush',
        slug: 'ac-gas-refill-coil-flush',
        description: 'Pressure vacuuming, leak detection, R22/R410A gas top-up, and outdoor unit washing.',
        startingPriceKobo: 2000000,
        startingPriceDisplay: '₦20,000',
      },
    ],
  },
  {
    id: 'errands-shopping',
    slug: 'errands-shopping',
    name: 'Errands & Shopping',
    shortName: 'Errands',
    description:
      'Reliable runners for Mile 12 / Oyingbo bulk market purchases, supermarket runs, and official document submissions.',
    icon: ShoppingBag,
    iconName: 'ShoppingBag',
    cardImage:
      'https://images.unsplash.com/photo-1542838132-92c53300491e?q=80&w=1200&auto=format&fit=crop',
    heroImage:
      'https://images.unsplash.com/photo-1578916171728-46686eac8d58?q=80&w=1600&auto=format&fit=crop',
    image:
      'https://images.unsplash.com/photo-1542838132-92c53300491e?q=80&w=1200&auto=format&fit=crop',
    accentColor: '#172B3A',
    badge: 'Popular',
    demandBadge: 'Popular',
    startingPriceKobo: 800000, // ₦8,000
    defaultStartingPrice: 800000,
    startingPriceDisplay: '₦8,000',
    popularSubServices: [
      'Bulk Market Shopping',
      'Document Pickup & Filing',
      'Pharmacy & Medication Run',
      'Bank & Office Queuing',
      'Gift Delivery & Surprise',
    ],
    subServices: [
      'Bulk Market Shopping',
      'Document Pickup & Filing',
      'Pharmacy & Medication Run',
      'Bank & Office Queuing',
      'Gift Delivery & Surprise',
    ],
    services: [
      {
        name: 'Fresh Market Bulk Shopping (Mile 12 / Oyingbo)',
        slug: 'fresh-market-bulk-shopping',
        description: 'Negotiated wholesale purchases of tubers, grains, proteins, and produce with photo receipts.',
        startingPriceKobo: 1200000,
        startingPriceDisplay: '₦12,000',
        isPopular: true,
      },
      {
        name: 'Document Clearance & Office Errand',
        slug: 'document-clearance-errand',
        description: 'Physical pickup, stamping, embassy queues, or courthouse filing with real-time status updates.',
        startingPriceKobo: 800000,
        startingPriceDisplay: '₦8,000',
      },
    ],
  },
  {
    id: 'delivery-logistics',
    slug: 'delivery-logistics',
    name: 'Delivery & Logistics',
    shortName: 'Logistics',
    description:
      'On-demand motorcycle dispatch riders, mini-van furniture moving, and fast Island-Mainland parcel transit.',
    icon: Truck,
    iconName: 'Truck',
    cardImage:
      'https://images.unsplash.com/photo-1586528116311-ad8dd3c8310d?q=80&w=1200&auto=format&fit=crop',
    heroImage:
      'https://images.unsplash.com/photo-1616401784845-180882ba9ba8?q=80&w=1600&auto=format&fit=crop',
    image:
      'https://images.unsplash.com/photo-1586528116311-ad8dd3c8310d?q=80&w=1200&auto=format&fit=crop',
    accentColor: '#087F5B',
    badge: 'Fast Transit',
    demandBadge: 'Fast Transit',
    startingPriceKobo: 1200000, // ₦12,000
    defaultStartingPrice: 1200000,
    startingPriceDisplay: '₦12,000',
    popularSubServices: [
      'Same-Day Motorcycle Dispatch',
      'Mini-Van Relocation',
      'Fragile Item Handling',
      'Business Inventory Haul',
      'Interstate Depot Drop',
    ],
    subServices: [
      'Same-Day Motorcycle Dispatch',
      'Mini-Van Relocation',
      'Fragile Item Handling',
      'Business Inventory Haul',
      'Interstate Depot Drop',
    ],
    services: [
      {
        name: 'Island-to-Mainland Express Package Delivery',
        slug: 'island-mainland-express',
        description: 'Tracked point-to-point delivery across bridges with digital sign-off and photo proof.',
        startingPriceKobo: 1200000,
        startingPriceDisplay: '₦12,000',
        isPopular: true,
      },
      {
        name: 'Apartment Move Mini-Van & Offloaders',
        slug: 'apartment-move-van',
        description: 'Covered transit van with 2 verified porters for bed frames, appliances, and wardrobe boxes.',
        startingPriceKobo: 3500000,
        startingPriceDisplay: '₦35,000',
      },
    ],
  },
  {
    id: 'digital-professional',
    slug: 'digital-professional',
    name: 'Digital & Professional',
    shortName: 'Digital',
    description:
      'Vetted Lagos professionals for CAC company filing, graphic design, bookkeeping, and remote administrative work.',
    icon: Laptop,
    iconName: 'Laptop',
    cardImage:
      'https://images.unsplash.com/photo-1522071820081-009f0129c71c?q=80&w=1200&auto=format&fit=crop',
    heroImage:
      'https://images.unsplash.com/photo-1531482615713-2afd69097998?q=80&w=1600&auto=format&fit=crop',
    image:
      'https://images.unsplash.com/photo-1522071820081-009f0129c71c?q=80&w=1200&auto=format&fit=crop',
    accentColor: '#172B3A',
    badge: 'Remote & Hybrid',
    demandBadge: 'Remote & Hybrid',
    startingPriceKobo: 2500000, // ₦25,000
    defaultStartingPrice: 2500000,
    startingPriceDisplay: '₦25,000',
    popularSubServices: [
      'CAC Business Registration',
      'Social Media Management',
      'Virtual Assistance',
      'Flyer & Brand Identity Design',
      'Website Setup & Fixes',
    ],
    subServices: [
      'CAC Business Registration',
      'Social Media Management',
      'Virtual Assistance',
      'Flyer & Brand Identity Design',
      'Website Setup & Fixes',
    ],
    services: [
      {
        name: 'CAC Business Name & Tax Registration',
        slug: 'cac-business-registration',
        description: 'Name reservation, documentation vetting, filing, and delivery of official CAC certificate.',
        startingPriceKobo: 3000000,
        startingPriceDisplay: '₦30,000',
        isPopular: true,
      },
      {
        name: 'Brand Identity & Marketing Assets Pack',
        slug: 'brand-identity-pack',
        description: 'Vector logo, business card, Instagram templates, and letterhead in print-ready formats.',
        startingPriceKobo: 2500000,
        startingPriceDisplay: '₦25,000',
      },
    ],
  },
  {
    id: 'events-assistance',
    slug: 'events-assistance',
    name: 'Events & Assistance',
    shortName: 'Events',
    description:
      'On-site event ushers, sound technicians, drinks chilling, and venue setup crews for Lagos celebrations.',
    icon: Calendar,
    iconName: 'Calendar',
    cardImage:
      'https://images.unsplash.com/photo-1511795409834-ef04bbd61622?q=80&w=1200&auto=format&fit=crop',
    heroImage:
      'https://images.unsplash.com/photo-1464366400600-7168b8af9bc3?q=80&w=1600&auto=format&fit=crop',
    image:
      'https://images.unsplash.com/photo-1511795409834-ef04bbd61622?q=80&w=1200&auto=format&fit=crop',
    accentColor: '#F4A340',
    badge: 'Weekend Rush',
    demandBadge: 'Weekend Rush',
    startingPriceKobo: 3000000, // ₦30,000
    defaultStartingPrice: 3000000,
    startingPriceDisplay: '₦30,000',
    popularSubServices: [
      'Event Ushers & Protocol',
      'Drinks Chilling & Bar Staff',
      'PA & Audio Tech Setup',
      'Event Photo & Video Coverage',
      'Post-Party Hall Cleanup',
    ],
    subServices: [
      'Event Ushers & Protocol',
      'Drinks Chilling & Bar Staff',
      'PA & Audio Tech Setup',
      'Event Photo & Video Coverage',
      'Post-Party Hall Cleanup',
    ],
    services: [
      {
        name: 'Trained Event Ushers & Guest Protocol Crew',
        slug: 'event-ushers-crew',
        description: 'Professional, uniformed ushers for guest coordination, program handoff, and VIP seating.',
        startingPriceKobo: 3000000,
        startingPriceDisplay: '₦30,000',
        isPopular: true,
      },
      {
        name: 'Post-Event Hall Scraping & Deep Clean',
        slug: 'post-event-cleanup',
        description: 'Fast post-event waste bagging, floor mopping, and venue handover to avoid forfeit deposits.',
        startingPriceKobo: 2000000,
        startingPriceDisplay: '₦20,000',
      },
    ],
  },
];

const DEFAULT_FALLBACK_CATEGORY: MarketplaceCategoryConfig = {
  id: 'general-task',
  slug: 'general-task',
  name: 'General Tasks & Services',
  shortName: 'General',
  description: 'Custom on-demand services and general manual tasks across Lagos.',
  icon: Layers,
  iconName: 'Layers',
  cardImage:
    'https://images.unsplash.com/photo-1521791136064-7986c2920216?q=80&w=1200&auto=format&fit=crop',
  heroImage:
    'https://images.unsplash.com/photo-1521791136064-7986c2920216?q=80&w=1600&auto=format&fit=crop',
  image:
    'https://images.unsplash.com/photo-1521791136064-7986c2920216?q=80&w=1200&auto=format&fit=crop',
  accentColor: '#172B3A',
  badge: 'Active',
  demandBadge: 'Active',
  startingPriceKobo: 1000000, // ₦10,000
  defaultStartingPrice: 1000000,
  startingPriceDisplay: '₦10,000',
  popularSubServices: ['Custom Handyman', 'Ad-hoc Assistance', 'Local Pickup'],
  subServices: ['Custom Handyman', 'Ad-hoc Assistance', 'Local Pickup'],
  services: [],
};

/**
 * Returns matching category config by slug or ID with fallback safety.
 */
export function getCategoryConfig(slug: string): MarketplaceCategoryConfig {
  const normalized = slug?.toLowerCase().trim();
  const match = MARKETPLACE_CATALOG.find(
    (c) => c.slug === normalized || c.id === normalized
  );

  if (match) return match;

  return {
    ...DEFAULT_FALLBACK_CATEGORY,
    id: normalized || 'general-task',
    slug: normalized || 'general-task',
    name: normalized
      ? normalized
          .replace(/-/g, ' ')
          .replace(/\b\w/g, (char) => char.toUpperCase())
      : 'General Task',
  };
}

/**
 * Returns high-demand featured services flattened across all categories.
 */
export function getFeaturedServices(): MarketplaceCategoryService[] {
  return MARKETPLACE_CATALOG.flatMap((cat) => cat.services).filter(
    (service) => service.isPopular
  );
}