
"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type { ReactNode } from "react";
import type { Data, Layout } from "plotly.js";

import {
  CalendarDays,
  Percent,
  XCircle,
  CheckCircle2,
  Clock3,
  UserRound,
  Filter,
  RotateCcw,
  Database,
  TrendingUp,
  Lightbulb,
  Store,
  Users,
  Share2,
  AlertCircle,
} from "lucide-react";

import MetricCard from "@/components/dashboard/metric-card";
import PlotlyChart from "@/components/charts/plotly-chart";

import {
  formatNumber,
  formatPercent,
  formatAverage,
} from "@/lib/analytics/overview";

import {
  fetchBookingAnalyticsDashboard,
  subscribeToBookingInserts,
  removeBookingSubscription,
  type BookingAnalyticsDashboardData,
  type BookingAnalyticsFilters,
} from "@/lib/data/bookings";

// ----------------------------------------------------------
// LABEL BAHASA INDONESIA
// ----------------------------------------------------------

const STATUS_LABELS: Record<string, string> = {
  "Check-Out": "Selesai",
  Canceled: "Dibatalkan",
  "No-Show": "Tidak hadir",
};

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

const CHANNEL_LABELS: Record<string, string> = {
  "TA/TO": "Agen perjalanan / operator tur",
  Direct: "Langsung",
  Corporate: "Korporasi",
  GDS: "Sistem distribusi global",
  Undefined: "Tidak terdefinisi",
};

const COLORS = {
  teal: "#168b83",
  blue: "#718daf",
  amber: "#d79b53",
  violet: "#927bb8",
  slate: "#91a0a8",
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

export default function BookingAnalyticsDashboard() {
  // --------------------------------------------------------
  // STATE DATA
  // --------------------------------------------------------

  const [dashboardData, setDashboardData] =
    useState<BookingAnalyticsDashboardData | null>(null);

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

  const filtersRef = useRef<BookingAnalyticsFilters>({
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

    void fetchBookingAnalyticsDashboard(filtersRef.current)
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
            : "Gagal mengambil analitik Booking dari Supabase.",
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

          void fetchBookingAnalyticsDashboard(filtersRef.current)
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
                "Gagal memperbarui Booking Analytics Realtime:",
                err,
              );
            });
        }, 350);
      },
      "booking-analytics-bookings-inserts",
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
    totalBookings: 0,
    cancelledBookings: 0,
    cancellationRate: 0,
    completedBookings: 0,
    noShowBookings: 0,
    averageLeadTime: null,
  };

  // --------------------------------------------------------
  // TREN PEMESANAN BULANAN
  // --------------------------------------------------------

  const monthlyData = useMemo(() => {
    return (dashboardData?.monthlyData ?? []).map((item) => ({
      ...item,

      label: new Intl.DateTimeFormat("id-ID", {
        month: "short",
        year: "numeric",
      }).format(new Date(item.year, item.month - 1, 1)),
    }));
  }, [dashboardData]);

  // --------------------------------------------------------
  // DISTRIBUSI SEGMEN PASAR
  // --------------------------------------------------------

  const marketData = useMemo(() => {
    return (dashboardData?.marketData ?? []).map((item) => ({
      market: item.market,
      label:
        item.market === "Tidak diketahui"
          ? item.market
          : displayLabel(item.market, MARKET_LABELS),
      count: item.count,
    }));
  }, [dashboardData]);

  // --------------------------------------------------------
  // DISTRIBUSI TIPE PELANGGAN
  // --------------------------------------------------------

  const customerData = useMemo(() => {
    return (dashboardData?.customerData ?? []).map((item) => ({
      customer: item.customer,
      label:
        item.customer === "Tidak diketahui"
          ? item.customer
          : displayLabel(item.customer, CUSTOMER_LABELS),
      count: item.count,
    }));
  }, [dashboardData]);

  // --------------------------------------------------------
  // DISTRIBUSI KANAL DISTRIBUSI
  // --------------------------------------------------------

  const channelData = useMemo(() => {
    return (dashboardData?.channelData ?? []).map((item) => ({
      channel: item.channel,
      label:
        item.channel === "Tidak diketahui"
          ? item.channel
          : displayLabel(item.channel, CHANNEL_LABELS),
      count: item.count,
    }));
  }, [dashboardData]);

  // --------------------------------------------------------
  // DISTRIBUSI STATUS RESERVASI
  // --------------------------------------------------------

  const statusData = useMemo(() => {
    return (dashboardData?.statusData ?? []).map((item) => ({
      status: item.status,
      label:
        item.status === "Tidak diketahui"
          ? item.status
          : displayLabel(item.status, STATUS_LABELS),
      count: item.count,
    }));
  }, [dashboardData]);

  // --------------------------------------------------------
  // DISTRIBUSI LEAD TIME
  // --------------------------------------------------------

  const leadTimeData = dashboardData?.leadTimeCounts ?? [];

  // --------------------------------------------------------
  // INSIGHT FAKTUAL
  // --------------------------------------------------------

  const peakMonth =
    monthlyData.length > 0
      ? monthlyData.reduce((best, current) =>
          current.total > best.total ? current : best,
        )
      : null;

  const dominantMarket = marketData[0] ?? null;
  const dominantCustomer = customerData[0] ?? null;
  const dominantChannel = channelData[0] ?? null;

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
    margin: { l: 48, r: 20, t: 18, b: 55 },
    font: {
      family: "Arial, sans-serif",
      color: "#53636b",
      size: 10,
    },
    xaxis: { ...commonAxis },
    yaxis: { ...commonAxis },
  };

  // --------------------------------------------------------
  // GRAFIK TREN PEMESANAN BULANAN
  // --------------------------------------------------------

  const trendChartData: Data[] = [
    {
      type: "scatter",
      mode: "lines+markers",
      name: "Hotel Kota",
      x: monthlyData.map((item) => item.label),
      y: monthlyData.map((item) => item.city),
      line: { color: COLORS.teal, width: 2.5 },
      marker: { size: 5 },
      hovertemplate:
        "%{x}<br>%{y:,} pemesanan<extra>Hotel Kota</extra>",
    },
    {
      type: "scatter",
      mode: "lines+markers",
      name: "Hotel Resor",
      x: monthlyData.map((item) => item.label),
      y: monthlyData.map((item) => item.resort),
      line: { color: COLORS.blue, width: 2.5 },
      marker: { size: 5 },
      hovertemplate:
        "%{x}<br>%{y:,} pemesanan<extra>Hotel Resor</extra>",
    },
  ];

  // --------------------------------------------------------
  // GRAFIK SEGMEN PASAR
  // --------------------------------------------------------

  const marketChartData: Data[] = [
    {
      type: "bar",
      orientation: "h",
      x: marketData.map((item) => item.count),
      y: marketData.map((item) => item.label),
      marker: {
        color: marketData.map((_, index) =>
          index === 0 ? COLORS.teal : COLORS.blue,
        ),
      },
      hovertemplate:
        "%{y}<br>%{x:,} pemesanan<extra></extra>",
    },
  ];

  // --------------------------------------------------------
  // GRAFIK STATUS RESERVASI
  // --------------------------------------------------------

  const statusChartData: Data[] = [
    {
      type: "pie",
      hole: 0.66,
      labels: statusData.map((item) => item.label),
      values: statusData.map((item) => item.count),
      textinfo: "percent",
      textposition: "inside",
      marker: {
        colors: [
          COLORS.teal,
          COLORS.amber,
          COLORS.blue,
          COLORS.slate,
        ],
        line: { color: "#ffffff", width: 3 },
      },
      hovertemplate:
        "%{label}<br>%{value:,} pemesanan<br>%{percent}<extra></extra>",
      sort: false,
    },
  ];

  // --------------------------------------------------------
  // GRAFIK DISTRIBUSI LEAD TIME
  // --------------------------------------------------------

  const leadTimeChartData: Data[] = [
    {
      type: "histogram",

      // PostgreSQL sudah mengelompokkan jumlah data
      // untuk setiap nilai lead time.
      x: leadTimeData.map((item) => item.leadTime),
      y: leadTimeData.map((item) => item.count),

      // Jumlahkan frekuensi untuk setiap bin.
      histfunc: "sum",
      nbinsx: 25,

      marker: {
        color: COLORS.teal,
        line: { color: "#ffffff", width: 0.5 },
      },

      hovertemplate:
        "Lead time: %{x} hari<br>Jumlah: %{y:,} pemesanan<extra></extra>",

      name: "Jumlah pemesanan",
    },
  ];

  // --------------------------------------------------------
  // GRAFIK TIPE PELANGGAN
  // --------------------------------------------------------

  const customerChartData: Data[] = [
    {
      type: "bar",
      orientation: "h",
      x: customerData.map((item) => item.count),
      y: customerData.map((item) => item.label),
      marker: {
        color: COLORS.violet,
      },
      hovertemplate:
        "%{y}<br>%{x:,} pemesanan<extra></extra>",
    },
  ];

  // --------------------------------------------------------
  // GRAFIK KANAL DISTRIBUSI
  // --------------------------------------------------------

  const channelChartData: Data[] = [
    {
      type: "bar",
      orientation: "h",
      x: channelData.map((item) => item.count),
      y: channelData.map((item) => item.label),
      marker: {
        color: COLORS.blue,
      },
      hovertemplate:
        "%{y}<br>%{x:,} pemesanan<extra></extra>",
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

        <h2>Memuat analisis pemesanan...</h2>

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

        <h2>Analitik pemesanan tidak dapat dimuat</h2>

        <p>
          {error ?? "Data analitik Booking belum tersedia."}
        </p>

        <p>
          Periksa koneksi database dan fungsi Booking Analytics di Supabase.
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
            HOTEL INTELLIGENCE / BOOKING
          </div>

          <h2>Mengungkap pola di balik setiap pemesanan.</h2>

          <p>
            Pelajari kapan pemesanan terjadi, dari mana pelanggan berasal
            dalam saluran distribusi, serta bagaimana karakteristik
            reservasi terbentuk.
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
            <label htmlFor="booking-hotel-filter">
              Jenis hotel
            </label>

            <select
              id="booking-hotel-filter"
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
            <label htmlFor="booking-year-filter">
              Tahun kedatangan
            </label>

            <select
              id="booking-year-filter"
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
            <label htmlFor="booking-market-filter">
              Segmen pasar
            </label>

            <select
              id="booking-market-filter"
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
            <label htmlFor="booking-customer-filter">
              Tipe pelanggan
            </label>

            <select
              id="booking-customer-filter"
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
            <label htmlFor="booking-status-filter">
              Status reservasi
            </label>

            <select
              id="booking-status-filter"
              value={selectedStatus}
              onChange={(event) => setSelectedStatus(event.target.value)}
            >
              <option value="all">Semua status</option>

              {statusOptions.map((status) => (
                <option key={status} value={status}>
                  {displayLabel(status, STATUS_LABELS)}
                </option>
              ))}
            </select>
          </div>
        </div>
      </section>

      {/* KPI */}

      <div className="section-heading">
        <div>
          <h2>Indikator utama pemesanan</h2>

          <p>
            Metrik dihitung dari{" "}
            {formatNumber(metrics.totalBookings)} observasi yang sesuai
            dengan filter aktif.
          </p>
        </div>

        <span className="section-tag">
          6 METRIK UTAMA
        </span>
      </div>

      <section className="metrics-grid">
        <MetricCard
          label="Total Pemesanan"
          value={formatNumber(metrics.totalBookings)}
          description="Jumlah seluruh observasi terfilter"
          icon={CalendarDays}
          tone="teal"
        />

        <MetricCard
          label="Tingkat Pembatalan"
          value={formatPercent(metrics.cancellationRate)}
          description="Proporsi pemesanan dengan is_canceled = 1"
          icon={Percent}
          tone="amber"
        />

        <MetricCard
          label="Pemesanan Dibatalkan"
          value={formatNumber(metrics.cancelledBookings)}
          description="Jumlah reservasi yang dibatalkan"
          icon={XCircle}
          tone="amber"
        />

        <MetricCard
          label="Pemesanan Selesai"
          value={formatNumber(metrics.completedBookings)}
          description="Reservasi dengan status Check-Out"
          icon={CheckCircle2}
          tone="blue"
        />

        <MetricCard
          label="Rata-rata Lead Time"
          value={
            metrics.averageLeadTime === null
              ? "—"
              : `${formatAverage(metrics.averageLeadTime)} hari`
          }
          description="Jarak pemesanan hingga tanggal kedatangan"
          icon={Clock3}
          tone="violet"
        />

        <MetricCard
          label="Reservasi No-Show"
          value={formatNumber(metrics.noShowBookings)}
          description="Reservasi dengan status No-Show"
          icon={UserRound}
          tone="blue"
        />
      </section>

      {/* CHARTS */}

      <div className="section-heading">
        <div>
          <h2>Eksplorasi pola pemesanan</h2>

          <p>
            Seluruh visualisasi diperbarui secara otomatis mengikuti
            filter analisis.
          </p>
        </div>

        <span className="section-tag">
          ANALISIS HISTORIS
        </span>
      </div>

      <section className="charts-grid">
        <ChartPanel
          title="Distribusi Pemesanan berdasarkan Bulan Kedatangan"
          subtitle="Jumlah pemesanan berdasarkan bulan kedatangan tamu dan jenis hotel."
        >
          <PlotlyChart
            data={trendChartData}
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
                title: { text: "Jumlah pemesanan" },
              },
            }}
          />
        </ChartPanel>

        <ChartPanel
          title="Distribusi Segmen Pasar"
          subtitle="Kontribusi setiap segmen pasar terhadap seluruh pemesanan."
        >
          <PlotlyChart
            data={marketChartData}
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
                l: 155,
                r: 20,
                t: 15,
                b: 45,
              },
            }}
          />
        </ChartPanel>

        <ChartPanel
          title="Distribusi Waktu Tunggu Pemesanan"
          subtitle="Sebaran lead time dalam satuan hari sebelum kedatangan."
        >
          <PlotlyChart
            data={leadTimeChartData}
            layout={{
              ...chartLayout,
              bargap: 0.08,
              xaxis: {
                ...commonAxis,
                title: { text: "Lead time (hari)" },
              },
              yaxis: {
                ...commonAxis,
                title: { text: "Jumlah pemesanan" },
              },
            }}
          />
        </ChartPanel>

        <ChartPanel
          title="Komposisi Tipe Pelanggan"
          subtitle="Jumlah pemesanan berdasarkan karakteristik pelanggan."
        >
          <PlotlyChart
            data={customerChartData}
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
                l: 125,
                r: 20,
                t: 15,
                b: 45,
              },
            }}
          />
        </ChartPanel>

        <ChartPanel
          title="Kanal Distribusi Pemesanan"
          subtitle="Perbandingan kanal yang digunakan untuk memperoleh reservasi."
        >
          <PlotlyChart
            data={channelChartData}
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
                l: 155,
                r: 20,
                t: 15,
                b: 45,
              },
            }}
          />
        </ChartPanel>

        <ChartPanel
          title="Komposisi Status Reservasi"
          subtitle="Proporsi pemesanan selesai, dibatalkan, dan tidak hadir."
        >
          <PlotlyChart
            data={statusChartData}
            layout={{
              ...chartLayout,
              showlegend: true,
              legend: {
                orientation: "h",
                y: -0.2,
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
      </section>

      {/* INSIGHTS */}

      <div className="section-heading">
        <div>
          <h2>Ringkasan temuan</h2>

          <p>
            Temuan deskriptif yang dihasilkan dari data dan filter aktif.
          </p>
        </div>
      </div>

      <section className="bottom-grid">
        <div className="panel">
          <div className="panel-header">
            <div>
              <h2 className="panel-title">
                Periode Pemesanan Tertinggi
              </h2>

              <p className="panel-subtitle">
                Bulan dengan jumlah pemesanan paling banyak.
              </p>
            </div>

            <div className="panel-icon-button">
              <Lightbulb size={17} />
            </div>
          </div>

          <div className="insight-content">
            <div className="insight-icon">
              <TrendingUp size={19} />
            </div>

            <div>
              <h3>
                {peakMonth
                  ? peakMonth.label
                  : "Data periode tidak tersedia"}
              </h3>

              <p>
                {peakMonth
                  ? `${formatNumber(peakMonth.total)} pemesanan tercatat pada periode ini berdasarkan filter aktif.`
                  : "Tidak ada data periode yang dapat dianalisis."}
              </p>
            </div>
          </div>
        </div>

        <div className="panel">
          <div className="panel-header">
            <div>
              <h2 className="panel-title">
                Segmen Pasar Terbesar
              </h2>

              <p className="panel-subtitle">
                Segmen dengan jumlah reservasi paling tinggi.
              </p>
            </div>

            <div className="panel-icon-button">
              <Store size={17} />
            </div>
          </div>

          <div className="insight-content">
            <div className="data-note-icon">
              <Store size={19} />
            </div>

            <div>
              <h3>
                {dominantMarket?.label ?? "Data tidak tersedia"}
              </h3>

              <p>
                {dominantMarket
                  ? `${formatNumber(dominantMarket.count)} pemesanan tercatat pada segmen ini.`
                  : "Tidak ada segmen pasar yang dapat dibandingkan."}
              </p>
            </div>
          </div>
        </div>

        <div className="panel">
          <div className="panel-header">
            <div>
              <h2 className="panel-title">
                Tipe Pelanggan Terbanyak
              </h2>

              <p className="panel-subtitle">
                Tipe pelanggan dengan frekuensi reservasi tertinggi.
              </p>
            </div>

            <div className="panel-icon-button">
              <Users size={17} />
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
                  ? `${formatNumber(dominantCustomer.count)} pemesanan berasal dari tipe pelanggan ini.`
                  : "Tidak ada tipe pelanggan yang dapat dibandingkan."}
              </p>
            </div>
          </div>
        </div>

        <div className="panel">
          <div className="panel-header">
            <div>
              <h2 className="panel-title">
                Kanal Distribusi Dominan
              </h2>

              <p className="panel-subtitle">
                Kanal dengan volume pemesanan paling tinggi.
              </p>
            </div>

            <div className="panel-icon-button">
              <Share2 size={17} />
            </div>
          </div>

          <div className="insight-content">
            <div className="data-note-icon">
              <Share2 size={19} />
            </div>

            <div>
              <h3>
                {dominantChannel?.label ?? "Data tidak tersedia"}
              </h3>

              <p>
                {dominantChannel
                  ? `${formatNumber(dominantChannel.count)} pemesanan tercatat melalui kanal ini.`
                  : "Tidak ada kanal distribusi yang dapat dibandingkan."}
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
              Lead time menunjukkan jarak waktu antara tanggal pemesanan
              dan tanggal kedatangan. Tingkat pembatalan dihitung
              berdasarkan proporsi is_canceled = 1 terhadap seluruh
              observasi pada data terfilter. Distribusi tipe pelanggan
              menunjukkan kategori pelanggan sebagaimana tercatat
              dalam dataset.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
