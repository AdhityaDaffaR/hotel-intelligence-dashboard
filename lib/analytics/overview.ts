import type { BookingRow } from "@/types/booking";

export type OverviewMetrics = {
  totalBookings: number;
  cancellationRate: number | null;
  completedBookings: number;
  averageAdr: number | null;
  averageLengthOfStay: number | null;
  totalGuests: number;
};

function validNumber(value: number | null): value is number {
  return typeof value === "number" && Number.isFinite(value);
}

function average(values: number[]): number | null {
  if (values.length === 0) return null;

  return values.reduce((sum, value) => sum + value, 0) / values.length;
}

export function calculateOverviewMetrics(
  rows: BookingRow[],
): OverviewMetrics {
  const validCancellationRows = rows.filter(
    (row) => row.is_canceled === 0 || row.is_canceled === 1,
  );

  const canceledBookings = validCancellationRows.filter(
    (row) => row.is_canceled === 1,
  ).length;

  const completedRows = rows.filter(
    (row) => row.reservation_status === "Check-Out",
  );

  const validAdrValues = rows
    .map((row) => row.adr)
    .filter(
      (value): value is number =>
        validNumber(value) && value >= 0,
    );

  const validStayValues = completedRows
    .map((row) => row.total_nights)
    .filter(
      (value): value is number =>
        validNumber(value) && value >= 0,
    );

  const totalGuests = rows.reduce((sum, row) => {
    return validNumber(row.guest_count)
      ? sum + row.guest_count
      : sum;
  }, 0);

  return {
    totalBookings: rows.length,

    cancellationRate:
      validCancellationRows.length > 0
        ? (canceledBookings / validCancellationRows.length) * 100
        : null,

    completedBookings: completedRows.length,

    averageAdr: average(validAdrValues),

    averageLengthOfStay: average(validStayValues),

    totalGuests,
  };
}

export function formatNumber(value: number): string {
  return new Intl.NumberFormat("id-ID", {
    maximumFractionDigits: 0,
  }).format(value);
}

export function formatPercent(value: number | null): string {
  if (value === null) return "—";

  return `${new Intl.NumberFormat("id-ID", {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  }).format(value)}%`;
}

export function formatDecimal(value: number | null): string {
  if (value === null) return "—";

  return new Intl.NumberFormat("id-ID", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(value);
}

export function formatAverage(value: number | null): string {
  if (value === null) return "—";

  return new Intl.NumberFormat("id-ID", {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  }).format(value);
}