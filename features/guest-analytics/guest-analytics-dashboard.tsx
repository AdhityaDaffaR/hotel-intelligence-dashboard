
"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type { ReactNode } from "react";
import type { Data, Layout } from "plotly.js";

import {
  Users,
  UserRound,
  Baby,
  Percent,
  Globe2,
  CalendarDays,
  Filter,
  RotateCcw,
  Database,
  TrendingUp,
  Lightbulb,
  Hotel,
  AlertCircle,
  UserRoundCheck,
  Share2,
} from "lucide-react";

import MetricCard from "@/components/dashboard/metric-card";
import PlotlyChart from "@/components/charts/plotly-chart";

import {
  formatNumber,
  formatPercent,
  formatAverage,
} from "@/lib/analytics/overview";

import {
  fetchGuestAnalyticsDashboard,
  subscribeToBookingInserts,
  removeBookingSubscription,
  type GuestAnalyticsDashboardData,
  type GuestAnalyticsFilters,
} from "@/lib/data/bookings";

// ----------------------------------------------------------
// LABEL BAHASA INDONESIA
// ----------------------------------------------------------

const HOTEL_LABELS: Record<string, string> = {
  "City Hotel": "Hotel Kota",
  "Resort Hotel": "Hotel Resor",
};

const MARKET_LABELS: Record<string, string> = {
  "Online TA": "Agen perjalanan online",
  "Offline TA/TO": "Agen perjalanan offline / operator tur",
  Direct: "Pemesanan langsung",
  Groups: "Grup",
  Corporate: "Korporasi",
  Complementary: "Komplementer",
  Aviation: "Penerbangan",
  Undefined: "Tidak terdefinisi",
};

const CUSTOMER_LABELS: Record<string, string> = {
  Transient: "Individu",
  "Transient-Party": "Individu / kelompok",
  Contract: "Kontrak",
  Group: "Grup",
};

const COLORS = {
  teal: "#168b83",
  blue: "#718daf",
  amber: "#d79b53",
  violet: "#927bb8",
  grid: "#edf1f2",
  text: "#8797a0",
};

// ----------------------------------------------------------
// HELPER
// ----------------------------------------------------------

function displayLabel(
  value: string,
  labels: Record<string, string>,
): string {
  return labels[value] ?? value;
}

function ChartPanel({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle: string;
  children: ReactNode;
}) {
  return (
    <section className="panel">
      <div className="panel-header">
        <div>
          <h2 className="panel-title">{title}</h2>
          <p className="panel-subtitle">{subtitle}</p>
        </div>
      </div>

      {children}
    </section>
  );
}

// ----------------------------------------------------------
// MAIN DASHBOARD
// ----------------------------------------------------------

export default function GuestAnalyticsDashboard() {
  // --------------------------------------------------------
  // STATE DATA
  // --------------------------------------------------------

  const [dashboardData, setDashboardData] =
    useState<GuestAnalyticsDashboardData | null>(null);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // --------------------------------------------------------
  // STATE FILTER
  // --------------------------------------------------------

  const [selectedHotel, setSelectedHotel] = useState("all");
  const [selectedYear, setSelectedYear] = useState("all");
  const [selectedMarket, setSelectedMarket] = useState("all");
  const [selectedCustomer, setSelectedCustomer] = useState("all");
  const [selectedStatus, setSelectedStatus] = useState("all");

  // --------------------------------------------------------
  // REF FILTER DAN REQUEST
  // --------------------------------------------------------

  const filtersRef = useRef<GuestAnalyticsFilters>({
    hotel: null,
    year: null,
    market: null,
    customer: null,
    status: null,
  });

  filtersRef.current = {
    hotel: selectedHotel === "all" ? null : selectedHotel,
    year: selectedYear === "all" ? null : Number(selectedYear),
    market: selectedMarket === "all" ? null : selectedMarket,
    customer: selectedCustomer === "all" ? null : selectedCustomer,
    status: selectedStatus === "all" ? null : selectedStatus,
  };

  const requestIdRef = useRef(0);
  const hasLoadedRef = useRef(false);

  const realtimeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(
    null,
  );

  // --------------------------------------------------------
  // MEMUAT ANALITIK DARI SUPABASE RPC
  // --------------------------------------------------------

  useEffect(() => {
    const requestId = ++requestIdRef.current;

    if (!hasLoadedRef.current) {
      setLoading(true);
    }

    setError(null);

    void fetchGuestAnalyticsDashboard(filtersRef.current)
      .then((result) => {
        if (requestId !== requestIdRef.current) {
          return;
        }

        setDashboardData(result);
        hasLoadedRef.current = true;
      })
      .catch((err) => {
        if (requestId !== requestIdRef.current) {
          return;
        }

        setError(
          err instanceof Error
            ? err.message
            : "Gagal mengambil analitik Guest dari Supabase.",
        );
      })
      .finally(() => {
        if (requestId === requestIdRef.current) {
          setLoading(false);
        }
      });

    return () => {
      if (requestId === requestIdRef.current) {
        requestIdRef.current += 1;
      }
    };
  }, [
    selectedHotel,
    selectedYear,
    selectedMarket,
    selectedCustomer,
    selectedStatus,
  ]);

  // --------------------------------------------------------
  // SUPABASE REALTIME
  // --------------------------------------------------------

  useEffect(() => {
    let active = true;

    const channel = subscribeToBookingInserts(
      () => {
        // Menggabungkan event INSERT yang datang berdekatan.
        if (realtimeTimerRef.current) {
          clearTimeout(realtimeTimerRef.current);
        }

        realtimeTimerRef.current = setTimeout(() => {
          if (!active) return;

          const requestId = ++requestIdRef.current;

          void fetchGuestAnalyticsDashboard(filtersRef.current)
            .then((result) => {
              if (
                !active ||
                requestId !== requestIdRef.current
              ) {
                return;
              }

              setDashboardData(result);
              setError(null);
            })
            .catch((err) => {
              if (!active) return;

              console.error(
                "Gagal memperbarui Guest Analytics Realtime:",
                err,
              );
            });
        }, 350);
      },
      "guest-analytics-bookings-inserts",
    );

    return () => {
      active = false;
      requestIdRef.current += 1;

      if (realtimeTimerRef.current) {
        clearTimeout(realtimeTimerRef.current);
        realtimeTimerRef.current = null;
      }

      void removeBookingSubscription(channel);
    };
  }, []);

  // --------------------------------------------------------
  // PILIHAN FILTER
  // --------------------------------------------------------

  const hotelOptions = dashboardData?.filterOptions.hotels ?? [];
  const marketOptions = dashboardData?.filterOptions.markets ?? [];
  const customerOptions = dashboardData?.filterOptions.customers ?? [];
  const statusOptions = dashboardData?.filterOptions.statuses ?? [];
  const yearOptions = dashboardData?.filterOptions.years ?? [];

  // --------------------------------------------------------
  // KPI UTAMA
  // --------------------------------------------------------

  const metrics = dashboardData?.metrics ?? {
    totalGuests: 0,
    averageGuestsPerBooking: null,
    validGuestBookings: 0,
    adults: 0,
    children: 0,
    babies: 0,
    repeatedGuestBookings: 0,
    repeatedGuestRate: 0,
    validRepeatBookings: 0,
    newGuestBookings: 0,
  };

  // --------------------------------------------------------
  // DISTRIBUSI NEGARA ASAL
  // Menghitung jumlah pemesanan, bukan individu unik.
  // --------------------------------------------------------

  const countryData = dashboardData?.countryData ?? [];

  const countryChartRows = useMemo(() => {
    const topCountries = countryData.slice(0, 10);

    const otherCount = countryData
      .slice(10)
      .reduce((sum, item) => sum + item.count, 0);

    if (otherCount > 0) {
      return [
        ...topCountries,
        {
          country: "Lainnya",
          count: otherCount,
        },
      ];
    }

    return topCountries;
  }, [countryData]);

  // --------------------------------------------------------
  // KOMPOSISI TAMU
  // --------------------------------------------------------

  const guestComposition = useMemo(
    () =>
      [
        {
          label: "Dewasa",
          value: metrics.adults,
        },
        {
          label: "Anak-anak",
          value: metrics.children,
        },
        {
          label: "Bayi",
          value: metrics.babies,
        },
      ].filter((item) => item.value > 0),
    [metrics],
  );

  // --------------------------------------------------------
  // TREN JUMLAH TAMU BULANAN
  // --------------------------------------------------------

  const monthlyGuestData = useMemo(() => {
    return (dashboardData?.monthlyGuestData ?? []).map((item) => ({
      ...item,

      label: new Intl.DateTimeFormat("id-ID", {
        month: "short",
        year: "numeric",
      }).format(new Date(item.year, item.month - 1, 1)),
    }));
  }, [dashboardData]);

  // --------------------------------------------------------
  // PEMESANAN TAMU BERULANG
  // Jumlah baris pemesanan, bukan individu unik.
  // --------------------------------------------------------

  const repeatGuestData = dashboardData?.repeatGuestData ?? [];

  // --------------------------------------------------------
  // RATA-RATA TAMU PER PEMESANAN BERDASARKAN HOTEL
  // --------------------------------------------------------

  const hotelGuestData = dashboardData?.hotelGuestData ?? [];

  const formattedHotelGuestData = useMemo(
    () =>
      hotelGuestData.map((item) => ({
        ...item,
        label: displayLabel(item.hotel, HOTEL_LABELS),
      })),
    [hotelGuestData],
  );

  // --------------------------------------------------------
  // JUMLAH TAMU BERDASARKAN TIPE PELANGGAN
  // --------------------------------------------------------

  const customerGuestData = dashboardData?.customerGuestData ?? [];

  const formattedCustomerGuestData = useMemo(
    () =>
      customerGuestData.map((item) => ({
        ...item,
        label:
          item.customer === "Tidak diketahui"
            ? item.customer
            : displayLabel(item.customer, CUSTOMER_LABELS),
      })),
    [customerGuestData],
  );

  // --------------------------------------------------------
  // INSIGHT
  // --------------------------------------------------------

  const dominantCountry = countryData[0] ?? null;

  const peakGuestMonth =
    monthlyGuestData.length > 0
      ? monthlyGuestData.reduce((best, current) =>
          current.total > best.total ? current : best,
        )
      : null;

  const dominantCustomer = formattedCustomerGuestData[0] ?? null;

  const highestAverageHotel = formattedHotelGuestData[0] ?? null;

  // --------------------------------------------------------
  // KONFIGURASI GRAFIK
  // --------------------------------------------------------

  const commonAxis = {
    showgrid: true,
    gridcolor: COLORS.grid,
    zeroline: false,
    linecolor: "#e8edef",
    tickfont: {
      size: 9,
      color: COLORS.text,
    },
  };

  const chartLayout: Partial<Layout> = {
    height: 310,
    autosize: true,
    showlegend: false,
    margin: {
      l: 48,
      r: 20,
      t: 18,
      b: 55,
    },
    font: {
      family: "Arial, sans-serif",
      color: "#53636b",
      size: 10,
    },
    xaxis: { ...commonAxis },
    yaxis: { ...commonAxis },
  };

  // --------------------------------------------------------
  // GRAFIK NEGARA ASAL
  // --------------------------------------------------------

  const countryChartData: Data[] = [
    {
      type: "bar",
      orientation: "h",
      x: countryChartRows.map((item) => item.count),
      y: countryChartRows.map((item) => item.country),
      marker: {
        color: countryChartRows.map((_, index) =>
          index === 0 ? COLORS.teal : COLORS.blue,
        ),
      },
      hovertemplate:
        "%{y}<br>%{x:,} pemesanan<extra></extra>",
    },
  ];

  // --------------------------------------------------------
  // GRAFIK KOMPOSISI TAMU
  // --------------------------------------------------------

  const compositionChartData: Data[] = [
    {
      type: "pie",
      hole: 0.66,
      labels: guestComposition.map((item) => item.label),
      values: guestComposition.map((item) => item.value),
      textinfo: "percent",
      textposition: "inside",
      marker: {
        colors: [
          COLORS.teal,
          COLORS.amber,
          COLORS.violet,
        ],
        line: { color: "#ffffff", width: 3 },
      },
      hovertemplate:
        "%{label}<br>%{value:,} tamu<br>%{percent}<extra></extra>",
      sort: false,
    },
  ];

  // --------------------------------------------------------
  // GRAFIK TREN JUMLAH TAMU
  // --------------------------------------------------------

  const guestTrendChartData: Data[] = [
    {
      type: "scatter",
      mode: "lines+markers",
      name: "Hotel Kota",
      x: monthlyGuestData.map((item) => item.label),
      y: monthlyGuestData.map((item) => item.city),
      line: {
        color: COLORS.teal,
        width: 2.5,
      },
      marker: { size: 5 },
      hovertemplate:
        "%{x}<br>%{y:,} tamu<extra>Hotel Kota</extra>",
    },
    {
      type: "scatter",
      mode: "lines+markers",
      name: "Hotel Resor",
      x: monthlyGuestData.map((item) => item.label),
      y: monthlyGuestData.map((item) => item.resort),
      line: {
        color: COLORS.blue,
        width: 2.5,
      },
      marker: { size: 5 },
      hovertemplate:
        "%{x}<br>%{y:,} tamu<extra>Hotel Resor</extra>",
    },
  ];

  // --------------------------------------------------------
  // GRAFIK TAMU BARU VS BERULANG
  // --------------------------------------------------------

  const repeatChartData: Data[] = [
    {
      type: "pie",
      hole: 0.66,
      labels: repeatGuestData.map((item) => item.label),
      values: repeatGuestData.map((item) => item.count),
      textinfo: "percent",
      textposition: "inside",
      marker: {
        colors: [
          COLORS.blue,
          COLORS.teal,
        ],
        line: { color: "#ffffff", width: 3 },
      },
      hovertemplate:
        "%{label}<br>%{value:,} pemesanan<br>%{percent}<extra></extra>",
      sort: false,
    },
  ];

  // --------------------------------------------------------
  // GRAFIK RATA-RATA TAMU PER HOTEL
  // --------------------------------------------------------

  const hotelGuestChartData: Data[] = [
    {
      type: "bar",
      orientation: "h",
      x: formattedHotelGuestData.map(
        (item) => item.averageGuests,
      ),
      y: formattedHotelGuestData.map(
        (item) => item.label,
      ),
      marker: {
        color: [
          COLORS.teal,
          COLORS.blue,
        ],
      },
      customdata: formattedHotelGuestData.map(
        (item) => item.bookingCount,
      ),
      hovertemplate:
        "%{y}<br>Rata-rata: %{x:.2f} tamu per pemesanan<br>Data: %{customdata:,} pemesanan<extra></extra>",
    },
  ];

  // --------------------------------------------------------
  // GRAFIK JUMLAH TAMU BERDASARKAN TIPE PELANGGAN
  // --------------------------------------------------------

  const customerGuestChartData: Data[] = [
    {
      type: "bar",
      orientation: "h",
      x: formattedCustomerGuestData.map(
        (item) => item.guestTotal,
      ),
      y: formattedCustomerGuestData.map(
        (item) => item.label,
      ),
      marker: {
        color: formattedCustomerGuestData.map((_, index) =>
          index === 0 ? COLORS.violet : COLORS.blue,
        ),
      },
      hovertemplate:
        "%{y}<br>%{x:,} tamu<extra></extra>",
    },
  ];

  // --------------------------------------------------------
  // FILTER RESET
  // --------------------------------------------------------

  function resetFilters() {
    setSelectedHotel("all");
    setSelectedYear("all");
    setSelectedMarket("all");
    setSelectedCustomer("all");
    setSelectedStatus("all");
  }

  const activeFilters = [
    selectedHotel !== "all",
    selectedYear !== "all",
    selectedMarket !== "all",
    selectedCustomer !== "all",
    selectedStatus !== "all",
  ].filter(Boolean).length;

  // --------------------------------------------------------
  // LOADING
  // --------------------------------------------------------

  if (loading) {
    return (
      <div className="dashboard-state">
        <div className="loading-dot" />

        <h2>Memuat analisis tamu...</h2>

        <p>
          Sistem sedang mengambil hasil analitik dari Supabase.
        </p>
      </div>
    );
  }

  // --------------------------------------------------------
  // ERROR
  // --------------------------------------------------------

  if (error || !dashboardData) {
    return (
      <div className="dashboard-state dashboard-error">
        <AlertCircle size={30} />

        <h2>Analitik tamu tidak dapat dimuat</h2>

        <p>
          {error ?? "Data Guest Analytics belum tersedia."}
        </p>

        <p>
          Periksa koneksi database dan fungsi Guest Analytics di Supabase.
        </p>
      </div>
    );
  }

  // --------------------------------------------------------
  // RENDER
  // --------------------------------------------------------

  return (
    <div className="page-stack">
      {/* INTRODUCTION */}

      <section className="overview-welcome">
        <div className="welcome-copy">
          <div className="eyebrow">
            HOTEL INTELLIGENCE / GUEST
          </div>

          <h2>Mengenali karakteristik di balik setiap tamu.</h2>

          <p>
            Pelajari asal negara, komposisi tamu, kebiasaan kunjungan,
            dan karakteristik pelanggan berdasarkan data pemesanan hotel.
          </p>
        </div>

        <div className="dataset-status">
          <div className="dataset-status-label">
            <Database size={13} />
            SUMBER DATA
          </div>

          <strong>Hotel Booking Demand</strong>

          <small>
            {formatNumber(dashboardData.datasetRowCount)} baris tersimpan
            di Supabase
          </small>
        </div>
      </section>

      {/* FILTERS */}

      <section className="filter-panel">
        <div className="filter-panel-heading">
          <div className="filter-title">
            <Filter size={16} />

            <span>Filter analisis</span>

            <span className="filter-count">
              {activeFilters} aktif
            </span>
          </div>

          <button
            type="button"
            className="filter-reset"
            onClick={resetFilters}
            disabled={activeFilters === 0}
          >
            <RotateCcw size={13} />
            Atur ulang
          </button>
        </div>

        <div className="filter-grid">
          <div className="filter-field">
            <label htmlFor="guest-hotel-filter">
              Jenis hotel
            </label>

            <select
              id="guest-hotel-filter"
              value={selectedHotel}
              onChange={(event) => setSelectedHotel(event.target.value)}
            >
              <option value="all">Semua jenis hotel</option>

              {hotelOptions.map((hotel) => (
                <option key={hotel} value={hotel}>
                  {displayLabel(hotel, HOTEL_LABELS)}
                </option>
              ))}
            </select>
          </div>

          <div className="filter-field">
            <label htmlFor="guest-year-filter">
              Tahun kedatangan
            </label>

            <select
              id="guest-year-filter"
              value={selectedYear}
              onChange={(event) => setSelectedYear(event.target.value)}
            >
              <option value="all">Semua tahun</option>

              {yearOptions.map((year) => (
                <option key={year} value={year}>
                  {year}
                </option>
              ))}
            </select>
          </div>

          <div className="filter-field">
            <label htmlFor="guest-market-filter">
              Segmen pasar
            </label>

            <select
              id="guest-market-filter"
              value={selectedMarket}
              onChange={(event) => setSelectedMarket(event.target.value)}
            >
              <option value="all">Semua segmen pasar</option>

              {marketOptions.map((market) => (
                <option key={market} value={market}>
                  {displayLabel(market, MARKET_LABELS)}
                </option>
              ))}
            </select>
          </div>

          <div className="filter-field">
            <label htmlFor="guest-customer-filter">
              Tipe pelanggan
            </label>

            <select
              id="guest-customer-filter"
              value={selectedCustomer}
              onChange={(event) => setSelectedCustomer(event.target.value)}
            >
              <option value="all">Semua tipe pelanggan</option>

              {customerOptions.map((customer) => (
                <option key={customer} value={customer}>
                  {displayLabel(customer, CUSTOMER_LABELS)}
                </option>
              ))}
            </select>
          </div>

          <div className="filter-field">
            <label htmlFor="guest-status-filter">
              Status reservasi
            </label>

            <select
              id="guest-status-filter"
              value={selectedStatus}
              onChange={(event) => setSelectedStatus(event.target.value)}
            >
              <option value="all">Semua status</option>

              {statusOptions.map((status) => (
                <option key={status} value={status}>
                  {status}
                </option>
              ))}
            </select>
          </div>
        </div>
      </section>

      {/* KPI */}

      <div className="section-heading">
        <div>
          <h2>Indikator utama tamu</h2>

          <p>
            Metrik berdasarkan{" "}
            {formatNumber(metrics.validGuestBookings)} pemesanan dengan
            jumlah tamu valid.
          </p>
        </div>

        <span className="section-tag">
          6 METRIK UTAMA
        </span>
      </div>

      <section className="metrics-grid">
        <MetricCard
          label="Total Tamu Tercatat"
          value={formatNumber(metrics.totalGuests)}
          description={`${formatNumber(metrics.validGuestBookings)} pemesanan dengan jumlah tamu valid`}
          icon={Users}
          tone="teal"
        />

        <MetricCard
          label="Rata-rata Tamu per Pemesanan"
          value={
            metrics.averageGuestsPerBooking === null
              ? "—"
              : formatAverage(metrics.averageGuestsPerBooking)
          }
          description="Rata-rata tamu pada pemesanan dengan data valid"
          icon={UserRound}
          tone="blue"
        />

        <MetricCard
          label="Total Tamu Dewasa"
          value={formatNumber(metrics.adults)}
          description="Akumulasi jumlah tamu kategori dewasa"
          icon={UserRound}
          tone="teal"
        />

        <MetricCard
          label="Total Anak-anak"
          value={formatNumber(metrics.children)}
          description="Akumulasi jumlah tamu kategori anak-anak"
          icon={Users}
          tone="violet"
        />

        <MetricCard
          label="Total Bayi"
          value={formatNumber(metrics.babies)}
          description="Akumulasi jumlah tamu kategori bayi"
          icon={Baby}
          tone="amber"
        />

        <MetricCard
          label="Proporsi Pemesanan Tamu Berulang"
          value={formatPercent(metrics.repeatedGuestRate)}
          description={`${formatNumber(metrics.repeatedGuestBookings)} pemesanan ditandai sebagai tamu berulang`}
          icon={Percent}
          tone="blue"
        />
      </section>

      {/* CHARTS */}

      <div className="section-heading">
        <div>
          <h2>Eksplorasi karakteristik tamu</h2>

          <p>
            Visualisasi diperbarui secara otomatis mengikuti filter analisis.
          </p>
        </div>

        <span className="section-tag">
          ANALISIS HISTORIS
        </span>
      </div>

      <section className="charts-grid">
        <ChartPanel
          title="Negara Asal Berdasarkan Jumlah Pemesanan"
          subtitle="Sepuluh negara dengan jumlah pemesanan tertinggi; sisanya digabung menjadi Lainnya."
        >
          <PlotlyChart
            data={countryChartData}
            layout={{
              ...chartLayout,
              xaxis: {
                ...commonAxis,
                title: { text: "Jumlah pemesanan" },
              },
              yaxis: {
                ...commonAxis,
                automargin: true,
              },
              margin: {
                l: 110,
                r: 20,
                t: 15,
                b: 45,
              },
            }}
          />
        </ChartPanel>

        <ChartPanel
          title="Komposisi Tamu"
          subtitle="Perbandingan jumlah dewasa, anak-anak, dan bayi."
        >
          <PlotlyChart
            data={compositionChartData}
            layout={{
              ...chartLayout,
              showlegend: true,
              legend: {
                orientation: "h",
                y: -0.18,
                x: 0,
                font: { size: 9 },
              },
              margin: {
                l: 12,
                r: 12,
                t: 12,
                b: 45,
              },
            }}
          />
        </ChartPanel>

        <ChartPanel
          title="Perkembangan Jumlah Tamu Bulanan"
          subtitle="Akumulasi jumlah tamu setiap bulan berdasarkan jenis hotel."
        >
          <PlotlyChart
            data={guestTrendChartData}
            layout={{
              ...chartLayout,
              showlegend: true,
              legend: {
                orientation: "h",
                y: -0.3,
                x: 0,
                font: { size: 9 },
              },
              xaxis: {
                ...commonAxis,
                title: { text: "Periode" },
                tickangle: -35,
              },
              yaxis: {
                ...commonAxis,
                title: { text: "Jumlah tamu" },
              },
            }}
          />
        </ChartPanel>

        <ChartPanel
          title="Komposisi Pemesanan Tamu Baru dan Berulang"
          subtitle="Jumlah pemesanan berdasarkan penanda is_repeated_guest."
        >
          <PlotlyChart
            data={repeatChartData}
            layout={{
              ...chartLayout,
              showlegend: true,
              legend: {
                orientation: "h",
                y: -0.18,
                x: 0,
                font: { size: 9 },
              },
              margin: {
                l: 12,
                r: 12,
                t: 12,
                b: 45,
              },
            }}
          />
        </ChartPanel>

        <ChartPanel
          title="Rata-rata Tamu per Pemesanan Berdasarkan Hotel"
          subtitle="Perbandingan rata-rata jumlah tamu dalam setiap pemesanan."
        >
          <PlotlyChart
            data={hotelGuestChartData}
            layout={{
              ...chartLayout,
              xaxis: {
                ...commonAxis,
                title: { text: "Rata-rata tamu per pemesanan" },
              },
              yaxis: {
                ...commonAxis,
                automargin: true,
              },
              margin: {
                l: 110,
                r: 20,
                t: 15,
                b: 45,
              },
            }}
          />
        </ChartPanel>

        <ChartPanel
          title="Jumlah Tamu Berdasarkan Tipe Pelanggan"
          subtitle="Akumulasi tamu dalam setiap kategori tipe pelanggan."
        >
          <PlotlyChart
            data={customerGuestChartData}
            layout={{
              ...chartLayout,
              xaxis: {
                ...commonAxis,
                title: { text: "Jumlah tamu" },
              },
              yaxis: {
                ...commonAxis,
                automargin: true,
              },
              margin: {
                l: 135,
                r: 20,
                t: 15,
                b: 45,
              },
            }}
          />
        </ChartPanel>
      </section>

      {/* INSIGHTS */}

      <div className="section-heading">
        <div>
          <h2>Ringkasan temuan</h2>

          <p>
            Temuan deskriptif berdasarkan data dan filter yang sedang aktif.
          </p>
        </div>
      </div>

      <section className="bottom-grid">
        <div className="panel">
          <div className="panel-header">
            <div>
              <h2 className="panel-title">
                Negara Asal dengan Pemesanan Terbanyak
              </h2>

              <p className="panel-subtitle">
                Berdasarkan jumlah observasi pemesanan.
              </p>
            </div>

            <div className="panel-icon-button">
              <Globe2 size={17} />
            </div>
          </div>

          <div className="insight-content">
            <div className="insight-icon">
              <Globe2 size={19} />
            </div>

            <div>
              <h3>
                {dominantCountry?.country ?? "Data tidak tersedia"}
              </h3>

              <p>
                {dominantCountry
                  ? `${formatNumber(dominantCountry.count)} pemesanan tercatat dari negara ini.`
                  : "Tidak ada data negara asal yang dapat dianalisis."}
              </p>
            </div>
          </div>
        </div>

        <div className="panel">
          <div className="panel-header">
            <div>
              <h2 className="panel-title">
                Periode dengan Jumlah Tamu Tertinggi
              </h2>

              <p className="panel-subtitle">
                Berdasarkan akumulasi tamu bulanan.
              </p>
            </div>

            <div className="panel-icon-button">
              <CalendarDays size={17} />
            </div>
          </div>

          <div className="insight-content">
            <div className="data-note-icon">
              <TrendingUp size={19} />
            </div>

            <div>
              <h3>
                {peakGuestMonth?.label ?? "Data tidak tersedia"}
              </h3>

              <p>
                {peakGuestMonth
                  ? `${formatNumber(peakGuestMonth.total)} tamu tercatat pada periode ini.`
                  : "Tidak ada data tanggal dan jumlah tamu yang valid."}
              </p>
            </div>
          </div>
        </div>

        <div className="panel">
          <div className="panel-header">
            <div>
              <h2 className="panel-title">
                Hotel dengan Rata-rata Tamu Tertinggi
              </h2>

              <p className="panel-subtitle">
                Berdasarkan jumlah tamu per pemesanan.
              </p>
            </div>

            <div className="panel-icon-button">
              <Hotel size={17} />
            </div>
          </div>

          <div className="insight-content">
            <div className="data-note-icon">
              <Hotel size={19} />
            </div>

            <div>
              <h3>
                {highestAverageHotel?.label ?? "Data tidak tersedia"}
              </h3>

              <p>
                {highestAverageHotel
                  ? `Rata-rata ${formatAverage(highestAverageHotel.averageGuests)} tamu per pemesanan dari ${formatNumber(highestAverageHotel.bookingCount)} pemesanan valid.`
                  : "Tidak ada data hotel yang dapat dibandingkan."}
              </p>
            </div>
          </div>
        </div>

        <div className="panel">
          <div className="panel-header">
            <div>
              <h2 className="panel-title">
                Tipe Pelanggan dengan Jumlah Tamu Terbanyak
              </h2>

              <p className="panel-subtitle">
                Berdasarkan akumulasi jumlah tamu.
              </p>
            </div>

            <div className="panel-icon-button">
              <UserRoundCheck size={17} />
            </div>
          </div>

          <div className="insight-content">
            <div className="data-note-icon">
              <Users size={19} />
            </div>

            <div>
              <h3>
                {dominantCustomer?.label ?? "Data tidak tersedia"}
              </h3>

              <p>
                {dominantCustomer
                  ? `${formatNumber(dominantCustomer.guestTotal)} tamu tercatat dalam tipe pelanggan ini.`
                  : "Tidak ada data tipe pelanggan yang dapat dibandingkan."}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* DATA NOTE */}

      <section className="panel">
        <div className="insight-content">
          <div className="panel-icon-button">
            <Lightbulb size={17} />
          </div>

          <div>
            <h3 className="panel-title">
              Catatan interpretasi
            </h3>

            <p className="panel-subtitle">
              Negara asal dihitung berdasarkan jumlah pemesanan, bukan
              jumlah individu unik. Jumlah tamu menggunakan guest_count
              apabila tersedia; jika tidak, nilainya dihitung dari adults,
              children, dan babies ketika ketiganya valid. Penanda
              is_repeated_guest menunjukkan pemesanan yang berasal dari
              pelanggan yang pernah memesan sebelumnya. Karena dataset
              tidak menyediakan identitas unik tamu, metrik tamu berulang
              pada dashboard ini dihitung berdasarkan jumlah baris
              pemesanan yang ditandai berulang, bukan jumlah orang unik.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
