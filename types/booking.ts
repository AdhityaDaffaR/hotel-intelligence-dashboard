export interface BookingRow {
  hotel: string | null;
  is_canceled: number | null;
  lead_time: number | null;

  arrival_date_year: number | null;
  arrival_month_number: number | null;
  arrival_date_month: string | null;
  arrival_date: string | null;

  total_nights: number | null;
  stays_in_weekend_nights: number | null;
  stays_in_week_nights: number | null;

  adults: number | null;
  children: number | null;
  babies: number | null;
  guest_count: number | null;

  country_display: string | null;
  market_segment_display: string | null;
  distribution_channel_display: string | null;
  customer_type_display: string | null;

  is_repeated_guest: number | null;
  adr: number | null;
  reservation_status: string | null;
}