/**
 * Müzayede Dünyası API sözleşmesi (canlı sunucudan doğrulandı) için tip tanımları.
 * Alanlar sunucudan eksik/`null` gelebileceği için çoğu opsiyonel tutuldu.
 */

export type ID = string | number;

export interface LotFeeBreakdown {
  price?: number;
  commission?: number;
  vat?: number;
  total?: number;
  commissionRatePct?: number;
  vatRatePct?: number;
  /** false: the house has not entered VAT, nothing is added. */
  vatSet?: boolean;
  vatPremiumPct?: number;
  vatHammerPct?: number;
}

export interface BidEntry {
  userId?: ID | null;
  id?: ID;
  amount?: number;
  price?: number;
  bidderName?: string;
  userName?: string;
  name?: string;
  at?: string | number;
  createdAt?: string | number;
  date?: string | number;
  /** Sunucu bazı kayıtlarda "siz" bilgisini gönderebilir. */
  isMine?: boolean;
  mine?: boolean;
}

export interface Lot {
  id: ID;
  lotNo?: number | string;
  title?: string;
  year?: number | string;
  technique?: string;
  dims?: string;
  desc?: string;
  description?: string;
  estLow?: number;
  estHigh?: number;
  startPrice?: number;
  currentBid?: number;
  status?: 'open' | 'sold' | 'unsold' | 'closed' | 'upcoming' | string;
  auction?: ID;
  auctionId?: ID | null;
  auctionName?: string;
  artistSlug?: string;
  sellerId?: ID;
  sellerName?: string;
  sellerWebsite?: string | null;
  hosting?: 'platform' | 'external';
  images?: string[];
  img?: string;
  buyNowPrice?: number | null;
  currency?: 'USD' | 'EUR' | 'GBP' | 'TRY';
  hammer?: number | null;
  featured?: boolean;
  endsAt?: number;
  auctionClosesAt?: number | null;
  endDate?: string;
  bidCount?: number;
  bids?: BidEntry[];
  nextIncrement?: number | null;
  nextBidFees?: LotFeeBreakdown | null;
  artist?: Artist | string | null;
  currentFees?: LotFeeBreakdown;
  showOpeningPrice?: boolean;
  source?: string;
  following?: boolean;
  [key: string]: unknown;
}

export interface Artist {
  id?: ID;
  name?: string;
  slug?: string;
  [key: string]: unknown;
}

export interface Auction {
  id: ID;
  name?: string;
  slug?: string;
  status?: 'past' | 'live' | 'scheduled' | string;
  category?: string;
  dateLabel?: string;
  location?: string;
  description?: string;
  coverImage?: string;
  bannerImage?: string;
  lotCount?: number;
  sellerName?: string;
  sellerLogo?: string;
  startsAt?: string | number | null;
  biddingClosesAt?: string | number | null;
  [key: string]: unknown;
}

export interface SiteInfo {
  brandName?: string;
  title?: string;
  tagline?: string;
  /** Canlı sunucudan doğrulanan alanlar: */
  contactAddress?: string;
  contactPhone?: string;
  contactEmail?: string;
  footerTagline?: string;
  aboutNote?: string;
  aboutParagraphs?: string[];
  homeCards?: Record<string, unknown>;
  [key: string]: unknown;
}

export interface HeroCta {
  label?: string;
  href?: string;
  cls?: string;
}

export interface HeroSlide {
  id?: ID;
  eyebrow?: string;
  title?: string;
  /** Sunucu "sub" alanını kullanıyor. */
  sub?: string;
  subtitle?: string;
  description?: string;
  /** Sunucu çıplak dosya adı döner ("hero-0-123.jpg"); `/images/` altında servis edilir. */
  bg?: string;
  image?: string;
  imageUrl?: string;
  coverImage?: string;
  positionY?: number;
  cta?: HeroCta[] | string;
  ctaLabel?: string;
  ctaHref?: string;
  href?: string;
  [key: string]: unknown;
}

export interface SliderAd {
  id: ID;
  title?: string;
  sellerName?: string;
  displaySellerName?: string;
  bannerImage?: string;
  link?: string;
  auctionId?: ID | null;
  auctionName?: string;
  auctionStatus?: string;
  auctionEndsAt?: number | null;
  status?: string;
  order?: number;
  [key: string]: unknown;
}

export interface UpcomingPreview {
  slug: string;
  tag?: string;
  title: string;
  desc?: string;
  dates?: string;
  img?: string;
  [key: string]: unknown;
}

export interface AuctionResult {
  id?: ID;
  lotNo?: number | string;
  title?: string;
  artist?: string | Artist;
  price?: number;
  hammerPrice?: number;
  soldAt?: string;
  image?: string;
  images?: string[];
  [key: string]: unknown;
}

export interface User {
  id: ID;
  name?: string;
  ad?: string;
  soyad?: string;
  email?: string;
  phone?: string;
  nationalId?: string;
  birthYear?: number | string;
  paddleNo?: string;
  biddingLimit?: number;
  kycApproved?: boolean;
  createdAt?: number;
  [key: string]: unknown;
}

export interface AuthResponse {
  token: string;
  user: User;
}

export interface LotsResponse {
  lots: Lot[];
  artists?: Artist[];
}

export interface AuctionsResponse {
  auctions: Auction[];
}

export interface SiteResponse {
  site: SiteInfo | null;
}


export type TranslationFields = {
  title?: string;
  name?: string;
  description?: string;
  desc?: string;
  technique?: string;
  dims?: string;
  artistName?: string;
  location?: string;
  category?: string;
};

export type TranslationRecord = Partial<Record<'en' | 'fr' | 'de' | 'es', TranslationFields>>;

export type TranslationBundle = {
  version: number;
  updatedAt: number;
  auctions: Record<string, TranslationRecord>;
  lots: Record<string, TranslationRecord>;
};


export type MyBid = {
  lotId: number;
  lotNo?: string | null;
  lotTitle?: string | null;
  auction?: string | null;
  amount: number;
  currency?: string | null;
  at: number;
  isWinning?: boolean;
  lotStatus?: string | null;
};

export type MyProfile = {
  user: User;
  bids: MyBid[];
  wonLots: Array<{ id: number; title?: string; hammer?: number }>;
  followedLots: Lot[];
};


export type SellerArchiveSetting = { keepPastAuctions: boolean; days: number };

export type GlobalSettings = {
  platformArchiveDays: number;
  sellers: Record<string, SellerArchiveSetting>;
  updatedAt: number;
};

export interface PrivateSale {
  id: ID;
  title: string;
  artistName: string;
  year?: number | null;
  technique?: string;
  dims?: string;
  description?: string;
  condition?: string;
  provenance?: string;
  askingPrice: number;
  currency: 'USD' | 'EUR' | 'GBP';
  images: string[];
  sellerId?: ID | null;
  sellerName?: string;
  sellerEmail?: string;
  status?: string;
  acceptsOffers?: boolean;
  standardTerms?: boolean;
  [key: string]: unknown;
}

export interface SelectArtistCard {
  slug: string;
  name: string;
  sellerName?: string;
  coverImage?: string;
  workCount?: number;
}

export interface SelectCategory {
  slug: string;
  name: string;
  saleIds?: ID[];
  artists?: SelectArtistCard[];
}

export interface SelectArtist extends SelectArtistCard {
  bio?: string;
  works?: Array<{ saleId: ID; title: string; year?: number | null; technique?: string; dims?: string; askingPrice?: number; currency?: string; image?: string; images?: string[] }>;
}


export interface NotificationItem {
  id: number;
  type?: string;
  title: string;
  body?: string;
  link?: string;
  readAt?: number | null;
  createdAt?: number;
}

export type AfterHammerLot = {
  id: number;
  title?: string;
  artist?: string;
  category?: string;
  technique?: string;
  dimensions?: string;
  year?: string;
  description?: string;
  image?: string;
  sellerName?: string;
  sellerSlug?: string;
  houseLabel?: string;
  askingPrice?: number;
  allInPrice?: number;
  currency?: string;
  saleEndsAt?: number;
  buyerPremiumPct?: number;
  vatPct?: number;
  shippingEstimate?: number;
  status?: string;
  createdAt?: number;
};
