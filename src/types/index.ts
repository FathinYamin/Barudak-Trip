export type UserRole = 'customer' | 'staff' | 'admin' | 'super_admin';

export type BookingStatus =
  | 'pending_payment'
  | 'confirmed'
  | 'cancelled'
  | 'expired'
  | 'completed'
  | 'refunded';

export type TripDifficulty = 'Pemula' | 'Menengah' | 'Menengah - Lanjut' | 'Menantang';

export type PaymentStatus = 'pending' | 'settlement' | 'capture' | 'deny' | 'cancel' | 'expire' | 'refund';

export type NotificationChannel = 'whatsapp' | 'email' | 'in_app';

export type NotificationDeliveryStatus = 'pending' | 'pending_configuration' | 'sent' | 'failed';

export type CmsPublishStatus = 'draft' | 'published';

export interface UserProfile {
  id: string;
  email: string;
  fullName: string;
  phone: string;
  role: UserRole;
  emergencyContactName?: string;
  emergencyContactPhone?: string;
  city?: string;
  referralCode: string;
  createdAt: string;
}

export interface Destination {
  id: string;
  slug: string;
  name: string;
  province: string;
  island: string;
  elevationMeters: number;
  summary: string;
  description: string;
  bestSeason: string;
  imageUrl: string;
  isPopular: boolean;
  tripCount?: number;
  createdAt: string;
}

export interface TripItineraryDay {
  day: number;
  title: string;
  elevation?: string;
  activities: string[];
}

export interface TripSchedule {
  id: string;
  tripId: string;
  departureDate: string;
  returnDate: string;
  meetingPoint: string;
  capacity: number;
  reservedSeats: number;
  confirmedSeats: number;
  priceOverride: number | null;
  status: 'open' | 'closed' | 'full' | 'completed';
  leadGuide?: string;
  trailNotice?: string;
  createdAt: string;
}

export interface Trip {
  id: string;
  slug: string;
  destinationId: string;
  title: string;
  mountainName: string;
  location: string;
  elevationMeters: number;
  durationDays: number;
  durationNights: number;
  difficulty: TripDifficulty;
  basePrice: number;
  shortDescription: string;
  description: string;
  imageUrl: string;
  galleryImages: string[];
  included: string[];
  excluded: string[];
  itinerary: TripItineraryDay[];
  requirements: string[];
  safetyInfo: string;
  cancellationPolicy: string;
  permitNote: string;
  isFeatured: boolean;
  isPublished: boolean;
  ratingAvg: number;
  reviewCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface BookingParticipant {
  id: string;
  bookingId: string;
  fullName: string;
  idNumber: string;
  gender: 'L' | 'P';
  phone: string;
  emergencyName: string;
  emergencyPhone: string;
  medicalNote?: string;
  sizeShirt?: 'S' | 'M' | 'L' | 'XL' | 'XXL';
}

export interface BookingStatusLog {
  status: BookingStatus;
  note: string;
  actor: string;
  at: string;
}

export interface Booking {
  id: string;
  bookingCode: string;
  userId: string | null;
  customerEmail: string;
  customerName: string;
  customerPhone: string;
  tripId: string;
  scheduleId: string;
  participantCount: number;
  unitPrice: number;
  subtotal: number;
  discountAmount: number;
  totalAmount: number;
  promoCode?: string;
  referralCodeUsed?: string;
  status: BookingStatus;
  termsAccepted: boolean;
  expiresAt: string;
  idempotencyKey?: string;
  notes?: string;
  participants: BookingParticipant[];
  statusHistory: BookingStatusLog[];
  createdAt: string;
  updatedAt: string;
}

export interface PaymentRecord {
  id: string;
  bookingId: string;
  orderId: string;
  provider: 'midtrans';
  transactionId?: string;
  snapToken?: string;
  redirectUrl?: string;
  paymentType?: string;
  grossAmount: number;
  status: PaymentStatus;
  integrationConfigured: boolean;
  rawStatusNote?: string;
  createdAt: string;
  updatedAt: string;
}

export interface PaymentWebhookEvent {
  id: string;
  orderId: string;
  statusCode: string;
  transactionStatus: string;
  signatureVerified: boolean;
  idempotencyHash: string;
  receivedAt: string;
}

export interface ETicket {
  id: string;
  ticketCode: string;
  bookingId: string;
  bookingCode: string;
  qrPayload: string;
  tripTitle: string;
  departureDate: string;
  meetingPoint: string;
  customerName: string;
  participantCount: number;
  issuedAt: string;
  checkedInAt: string | null;
  checkedInBy: string | null;
  checkInCount: number;
}

export interface RefundRequest {
  id: string;
  bookingId: string;
  bookingCode: string;
  userId: string | null;
  amountRequested: number;
  reason: string;
  bankInfo: string;
  status: 'pending' | 'approved' | 'rejected' | 'processed';
  adminNote?: string;
  createdAt: string;
  updatedAt: string;
}

export interface Review {
  id: string;
  tripId: string;
  userId: string;
  authorName: string;
  rating: number;
  comment: string;
  departureMonth: string;
  createdAt: string;
}

export interface PromoCode {
  id: string;
  code: string;
  description: string;
  discountType: 'percent' | 'fixed';
  discountValue: number;
  minParticipants: number;
  maxDiscountAmount: number | null;
  quota: number;
  usedCount: number;
  validUntil: string;
  isActive: boolean;
}

export interface ReferralCode {
  id: string;
  code: string;
  ownerUserId: string;
  ownerName: string;
  discountPercent: number;
  usageCount: number;
  isActive: boolean;
}

export interface BlogPost {
  id: string;
  slug: string;
  title: string;
  category: string;
  excerpt: string;
  content: string;
  author: string;
  readTimeMinutes: number;
  imageUrl: string;
  status: CmsPublishStatus;
  seoTitle?: string;
  seoDescription?: string;
  publishedAt: string | null;
  createdAt: string;
}

export interface Testimonial {
  id: string;
  name: string;
  role: string;
  tripName: string;
  quote: string;
  rating: number;
  isVisible: boolean;
}

export interface FaqItem {
  id: string;
  category: string;
  question: string;
  answer: string;
  sortOrder: number;
  isVisible: boolean;
}

export interface GalleryAsset {
  id: string;
  title: string;
  location: string;
  elevation?: string;
  imageUrl: string;
  caption: string;
  isVisible: boolean;
}

export interface HomepageSection {
  id: string;
  type:
    | 'hero'
    | 'search'
    | 'popular_destinations'
    | 'featured_trips'
    | 'upcoming_departures'
    | 'why_choose'
    | 'how_it_works'
    | 'testimonials'
    | 'gallery'
    | 'blog'
    | 'faq'
    | 'cta';
  title: string;
  subtitle: string;
  isVisible: boolean;
  sortOrder: number;
  ctaLabel?: string;
  ctaHref?: string;
  secondaryCtaLabel?: string;
  secondaryCtaHref?: string;
  backgroundImage?: string;
}

export interface SiteSettings {
  brandName: string;
  tagline: string;
  announcementText: string;
  announcementActive: boolean;
  contactEmail: string;
  contactPhone: string;
  whatsappDisplay: string;
  officeAddress: string;
  instagramUrl: string;
  youtubeUrl: string;
  tiktokUrl: string;
  seoTitle: string;
  seoDescription: string;
  aboutStory: string;
  aboutMission: string;
  aboutSafetyCommitment: string;
  cmsStatus: CmsPublishStatus;
  cmsPublishedAt: string;
  cmsRevisionCount: number;
}

export interface NotificationTemplate {
  id: string;
  eventKey: string;
  label: string;
  audience: 'customer' | 'admin';
  channel: NotificationChannel;
  isActive: boolean;
  subject: string;
  body: string;
  whatsappTemplateName?: string;
}

export interface NotificationLog {
  id: string;
  eventKey: string;
  channel: NotificationChannel;
  recipient: string;
  subject: string;
  status: NotificationDeliveryStatus;
  errorMessage?: string;
  createdAt: string;
}

export interface EmergencyContact {
  id: string;
  region: string;
  label: string;
  phone: string;
  notes: string;
}

export interface OperationalChecklistItem {
  id: string;
  scheduleId: string;
  label: string;
  completed: boolean;
  updatedBy: string;
}

export interface AuditLog {
  id: string;
  actorEmail: string;
  actorRole: string;
  action: string;
  entityType: string;
  entityId: string;
  details: string;
  createdAt: string;
}

export interface IntegrationStatus {
  supabaseConfigured: boolean;
  midtransConfigured: boolean;
  midtransIsProduction: boolean;
  whatsappConfigured: boolean;
  emailConfigured: boolean;
  adminClaimed: boolean;
  adminPasscodeFromEnv: boolean;
}

export interface PublicSitePayload {
  settings: SiteSettings;
  homepageSections: HomepageSection[];
  destinations: Destination[];
  trips: Trip[];
  schedules: TripSchedule[];
  testimonials: Testimonial[];
  faqs: FaqItem[];
  gallery: GalleryAsset[];
  blogPosts: BlogPost[];
  emergencyContacts: EmergencyContact[];
  integrations: IntegrationStatus;
}
