
import { supabase } from "@/lib/supabase/client";
import type { RealtimeChannel } from "@supabase/supabase-js";

// ==========================================================
// OVERVIEW DASHBOARD
// ==========================================================

export interface OverviewFilters {
  hotel: string | null;
  year: number | null;
  market: string | null;
  status: string | null;
}

export interface OverviewFilterOptions {
  hotels: string[];
  years: number[];
  markets: string[];
  statuses: string[];
}

export interface OverviewMetricsData {
  totalBookings: number;
  cancellationRate: number | null;
  completedBookings: number;
  averageAdr: number | null;
  averageLengthOfStay: number | null;
  totalGuests: number;
}

export interface MonthlyBookingData {
  year: number;
  month: number;
  city: number;
  resort: number;
}

export interface ReservationStatusData {
  status: string;
  count: number;
}

export interface HotelBookingData {
  hotel: string;
  count: number;
}

export interface LeadTimeCount {
  leadTime: number;
  count: number;
}

export interface OverviewDashboardData {
  datasetRowCount: number;
  filterOptions: OverviewFilterOptions;
  metrics: OverviewMetricsData;
  monthlyData: MonthlyBookingData[];
  statusData: ReservationStatusData[];
  hotelData: HotelBookingData[];
  leadTimeCounts: LeadTimeCount[];
}

export async function fetchOverviewDashboard(
  filters: OverviewFilters,
): Promise<OverviewDashboardData> {
  const { data, error } = await supabase.rpc(
    "get_overview_dashboard",
    {
      p_hotel: filters.hotel,
      p_year: filters.year,
      p_market: filters.market,
      p_status: filters.status,
    },
  );

  if (error) {
    throw new Error(
      `Gagal mengambil analitik Overview: ${error.message}`,
    );
  }

  if (!data || typeof data !== "object" || Array.isArray(data)) {
    throw new Error(
      "Format respons analitik Overview dari Supabase tidak valid.",
    );
  }

  return data as unknown as OverviewDashboardData;
}

// ==========================================================
// BOOKING ANALYTICS DASHBOARD
// ==========================================================

export interface BookingAnalyticsFilters {
  hotel: string | null;
  year: number | null;
  market: string | null;
  customer: string | null;
  status: string | null;
}

export interface BookingAnalyticsFilterOptions {
  hotels: string[];
  years: number[];
  markets: string[];
  customers: string[];
  statuses: string[];
}

export interface BookingAnalyticsMetrics {
  totalBookings: number;
  cancelledBookings: number;
  cancellationRate: number;
  completedBookings: number;
  noShowBookings: number;
  averageLeadTime: number | null;
}

export interface BookingMonthlyData {
  year: number;
  month: number;
  total: number;
  city: number;
  resort: number;
}

export interface BookingMarketData {
  market: string;
  count: number;
}

export interface BookingCustomerData {
  customer: string;
  count: number;
}

export interface BookingChannelData {
  channel: string;
  count: number;
}

export interface BookingStatusData {
  status: string;
  count: number;
}

export interface BookingLeadTimeCount {
  leadTime: number;
  count: number;
}

export interface BookingAnalyticsDashboardData {
  datasetRowCount: number;
  filterOptions: BookingAnalyticsFilterOptions;
  metrics: BookingAnalyticsMetrics;
  monthlyData: BookingMonthlyData[];
  marketData: BookingMarketData[];
  customerData: BookingCustomerData[];
  channelData: BookingChannelData[];
  statusData: BookingStatusData[];
  leadTimeCounts: BookingLeadTimeCount[];
}

export async function fetchBookingAnalyticsDashboard(
  filters: BookingAnalyticsFilters,
): Promise<BookingAnalyticsDashboardData> {
  const { data, error } = await supabase.rpc(
    "get_booking_analytics_dashboard",
    {
      p_hotel: filters.hotel,
      p_year: filters.year,
      p_market: filters.market,
      p_customer: filters.customer,
      p_status: filters.status,
    },
  );

  if (error) {
    throw new Error(
      `Gagal mengambil analitik Booking: ${error.message}`,
    );
  }

  if (!data || typeof data !== "object" || Array.isArray(data)) {
    throw new Error(
      "Format respons Booking Analytics dari Supabase tidak valid.",
    );
  }

  return data as unknown as BookingAnalyticsDashboardData;
}

// ==========================================================
// GUEST ANALYTICS DASHBOARD
// ==========================================================

export interface GuestAnalyticsFilters {
  hotel: string | null;
  year: number | null;
  market: string | null;
  customer: string | null;
  status: string | null;
}

export interface GuestAnalyticsFilterOptions {
  hotels: string[];
  years: number[];
  markets: string[];
  customers: string[];
  statuses: string[];
}

export interface GuestAnalyticsMetrics {
  totalGuests: number;
  averageGuestsPerBooking: number | null;
  validGuestBookings: number;
  adults: number;
  children: number;
  babies: number;
  repeatedGuestBookings: number;
  repeatedGuestRate: number;
  validRepeatBookings: number;
  newGuestBookings: number;
}

export interface CountryGuestData {
  country: string;
  count: number;
}

export interface MonthlyGuestData {
  year: number;
  month: number;
  city: number;
  resort: number;
  total: number;
}

export interface RepeatGuestData {
  label: string;
  count: number;
}

export interface HotelGuestData {
  hotel: string;
  averageGuests: number;
  guestTotal: number;
  bookingCount: number;
}

export interface CustomerGuestData {
  customer: string;
  guestTotal: number;
  bookingCount: number;
}

export interface GuestAnalyticsDashboardData {
  datasetRowCount: number;
  filterOptions: GuestAnalyticsFilterOptions;
  metrics: GuestAnalyticsMetrics;
  countryData: CountryGuestData[];
  monthlyGuestData: MonthlyGuestData[];
  repeatGuestData: RepeatGuestData[];
  hotelGuestData: HotelGuestData[];
  customerGuestData: CustomerGuestData[];
}

export async function fetchGuestAnalyticsDashboard(
  filters: GuestAnalyticsFilters,
): Promise<GuestAnalyticsDashboardData> {
  const { data, error } = await supabase.rpc(
    "get_guest_analytics_dashboard",
    {
      p_hotel: filters.hotel,
      p_year: filters.year,
      p_market: filters.market,
      p_customer: filters.customer,
      p_status: filters.status,
    },
  );

  if (error) {
    throw new Error(
      `Gagal mengambil analitik Guest: ${error.message}`,
    );
  }

  if (!data || typeof data !== "object" || Array.isArray(data)) {
    throw new Error(
      "Format respons Guest Analytics dari Supabase tidak valid.",
    );
  }

  return data as unknown as GuestAnalyticsDashboardData;
}

// ==========================================================
// SUPABASE REALTIME
// ==========================================================

export function subscribeToBookingInserts(
  onInsert: () => void,
  channelName = "overview-bookings-inserts",
): RealtimeChannel {
  return supabase
    .channel(channelName)
    .on(
      "postgres_changes",
      {
        event: "INSERT",
        schema: "public",
        table: "bookings",
      },
      () => {
        onInsert();
      },
    )
    .subscribe();
}

export function removeBookingSubscription(
  channel: RealtimeChannel,
) {
  return supabase.removeChannel(channel);
}


// ==========================================================
// REVENUE & PRICING DASHBOARD
// ==========================================================

export interface RevenuePricingFilters {
  hotel: string | null;
  year: number | null;
  market: string | null;
  customer: string | null;
  status: string | null;
}

export interface RevenuePricingFilterOptions {
  hotels: string[];
  years: number[];
  markets: string[];
  customers: string[];
  statuses: string[];
}

export interface RevenuePricingMetrics {
  totalBookings: number;
  averageAdr: number | null;
  medianAdr: number | null;
  estimatedCompletedValue: number;
  highestAdr: number | null;
  averageLengthOfStay: number | null;
  validAdrCount: number;
  completedValueCount: number;
}

export interface RevenueMonthlyData {
  year: number;
  month: number;
  cityAverageAdr: number | null;
  resortAverageAdr: number | null;
  cityEstimatedValue: number;
  resortEstimatedValue: number;
  totalEstimatedValue: number;
}

export interface RevenueHotelData {
  hotel: string;
  averageAdr: number;
  count: number;
}

export interface RevenueMarketData {
  market: string;
  averageAdr: number;
  count: number;
}

export interface RevenueCustomerData {
  customer: string;
  averageAdr: number;
  count: number;
}

export interface RevenuePricingDashboardData {
  datasetRowCount: number;
  filterOptions: RevenuePricingFilterOptions;
  metrics: RevenuePricingMetrics;
  monthlyData: RevenueMonthlyData[];
  hotelData: RevenueHotelData[];
  marketData: RevenueMarketData[];
  customerData: RevenueCustomerData[];
}

export async function fetchRevenuePricingDashboard(
  filters: RevenuePricingFilters,
): Promise<RevenuePricingDashboardData> {
  const { data, error } = await supabase.rpc(
    "get_revenue_pricing_dashboard",
    {
      p_hotel: filters.hotel,
      p_year: filters.year,
      p_market: filters.market,
      p_customer: filters.customer,
      p_status: filters.status,
    },
  );

  if (error) {
    throw new Error(
      `Gagal mengambil analitik Revenue & Pricing: ${error.message}`,
    );
  }

  if (!data || typeof data !== "object" || Array.isArray(data)) {
    throw new Error(
      "Format respons Revenue & Pricing dari Supabase tidak valid.",
    );
  }

  return data as unknown as RevenuePricingDashboardData;
}
