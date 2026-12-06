
"use client";

import { useEffect, useMemo, useRef, useState } from "react";

import {
  CalendarDays,
  Percent,
  CheckCircle2,
  Banknote,
  Moon,
  Users,
  TrendingUp,
  Hotel,
  RotateCcw,
  Filter,
  Lightbulb,
  AlertCircle,
  Database,
} from "lucide-react";

import type { Data, Layout } from "plotly.js";
import type { ReactNode } from "react";

import MetricCard from "@/components/dashboard/metric-card";
import PlotlyChart from "@/components/charts/plotly-chart";

import {
  formatNumber,
  formatPercent,
  formatDecimal,
  formatAverage,
} from "@/lib/analytics/overview";

import {
  fetchOverviewDashboard,
  subscribeToBookingInserts,
  removeBookingSubscription,
  type OverviewDashboardData,
  type OverviewFilters,
} from "@/lib/data/bookings";

// ----------------------------------------------------------
// LABEL TERJEMAHAN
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
  Direct: "Langsung",
  Groups: "Grup",
  Corporate: "Korporasi",
  Complementary: "Komplementer",
  Aviation: "Penerbangan",
  Undefined: "Tidak terdefinisi",
};

// ----------------------------------------------------------
// KOMPONEN PANEL GRAFIK
// ----------------------------------------------------------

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
// OVERVIEW DASHBOARD
// ----------------------------------------------------------

export default function OverviewDashboard() {
  // --------------------------------------------------------
  // STATE DATA
  // --------------------------------------------------------

  const [dashboardData, setDashboardData] =
    useState<OverviewDashboardData | null>(null);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // --------------------------------------------------------
  // STATE FILTER
  // --------------------------------------------------------

  const [selectedHotel, setSelectedHotel] = useState("all");
  const [selectedYear, setSelectedYear] = useState("all");
  const [selectedMarket, setSelectedMarket] = useState("all");
  const [selectedStatus, setSelectedStatus] = useState("all");

  // --------------------------------------------------------
  // REF FILTER DAN REQUEST
  // --------------------------------------------------------

  const filtersRef = useRef<OverviewFilters>({
    hotel: null,
    year: null,
    market: null,
    status: null,
  });

  filtersRef.current = {
    hotel: selectedHotel === "all" ? null : selectedHotel,
    year: selectedYear === "all" ? null : Number(selectedYear),
    market: selectedMarket === "all" ? null : selectedMarket,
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

    void fetchOverviewDashboard(filtersRef.current)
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
            : "Gagal mengambil analitik dari Supabase.",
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
    selectedStatus,
  ]);

  // --------------------------------------------------------
  // SUPABASE REALTIME
  // --------------------------------------------------------

  useEffect(() => {
    let active = true;

    const channel = subscribeToBookingInserts(() => {
      // Menggabungkan event INSERT yang datang berdekatan.
      if (realtimeTimerRef.current) {
        clearTimeout(realtimeTimerRef.current);
      }

      realtimeTimerRef.current = setTimeout(() => {
        if (!active) return;

        const requestId = ++requestIdRef.current;

        void fetchOverviewDashboard(filtersRef.current)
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
              "Gagal memperbarui analitik Realtime:",
              err,
            );
          });
      }, 350);
    });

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
  // PILIHAN FILTER DARI DATABASE
  // --------------------------------------------------------

  const hotelOptions = dashboardData?.filterOptions.hotels ?? [];

  const marketOptions = dashboardData?.filterOptions.markets ?? [];

  const statusOptions = dashboardData?.filterOptions.statuses ?? [];

  const yearOptions = dashboardData?.filterOptions.years ?? [];

  // --------------------------------------------------------
  // KPI DARI DATABASE
  // --------------------------------------------------------

  const metrics = dashboardData?.metrics ?? {
    totalBookings: 0,
    cancellationRate: null,
    completedBookings: 0,
    averageAdr: null,
    averageLengthOfStay: null,
    totalGuests: 0,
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

      total: item.city + item.resort,
    }));
  }, [dashboardData]);

  // --------------------------------------------------------
  // STATUS RESERVASI
  // --------------------------------------------------------

  const statusData = useMemo(() => {
    return (dashboardData?.statusData ?? []).map((item) => ({
      label: STATUS_LABELS[item.status] ?? item.status,
      count: item.count,
    }));
  }, [dashboardData]);

  // --------------------------------------------------------
  // PERBANDINGAN HOTEL
  // --------------------------------------------------------

  const hotelData = useMemo(() => {
    return (dashboardData?.hotelData ?? []).map((item) => ({
      hotel: HOTEL_LABELS[item.hotel] ?? item.hotel,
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
      : undefined;

  const dominantHotel =
    hotelData.length > 0
      ? hotelData.reduce((best, current) =>
          current.count > best.count ? current : best,
        )
      : undefined;

  // --------------------------------------------------------
  // KONFIGURASI GRAFIK
  // --------------------------------------------------------

  const commonAxis = {
    showgrid: true,
    gridcolor: "#edf1f2",
    zeroline: false,
    linecolor: "#e8edef",
    tickfont: {
      size: 9,
      color: "#8797a0",
    },
  };

  const chartLayout: Partial<Layout> = {
    height: 310,
    autosize: true,
    showlegend: true,
    legend: {
      orientation: "h",
      y: -0.25,
      x: 0,
      font: { size: 9 },
    },
    xaxis: { ...commonAxis },
    yaxis: { ...commonAxis },
  };

  // --------------------------------------------------------
  // GRAFIK TREN BULANAN
  // --------------------------------------------------------

  const trendChartData: Data[] = [
    {
      type: "scatter",
      mode: "lines+markers",
      name: "Hotel Kota",
      x: monthlyData.map((item) => item.label),
      y: monthlyData.map((item) => item.city),
      line: { color: "#168b83", width: 2.5 },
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
      line: { color: "#718daf", width: 2.5 },
      marker: { size: 5 },
      hovertemplate:
        "%{x}<br>%{y:,} pemesanan<extra>Hotel Resor</extra>",
    },
  ];

  // --------------------------------------------------------
  // GRAFIK STATUS RESERVASI
  // --------------------------------------------------------

  const statusChartData: Data[] = [
    {
      type: "pie",
      hole: 0.68,
      labels: statusData.map((item) => item.label),
      values: statusData.map((item) => item.count),
      textinfo: "percent",
      textposition: "inside",
      marker: {
        colors: ["#168b83", "#d79b53", "#718daf", "#b6c1c6"],
        line: { color: "#ffffff", width: 3 },
      },
      hovertemplate:
        "%{label}<br>%{value:,} pemesanan<br>%{percent}<extra></extra>",
      sort: false,
    },
  ];

  // --------------------------------------------------------
  // GRAFIK PERBANDINGAN HOTEL
  // --------------------------------------------------------

  const hotelChartData: Data[] = [
    {
      type: "bar",
      x: hotelData.map((item) => item.count),
      y: hotelData.map((item) => item.hotel),
      orientation: "h",
      marker: {
        color: ["#168b83", "#718daf"],
      },
      hovertemplate:
        "%{y}<br>%{x:,} pemesanan<extra></extra>",
    },
  ];

  // --------------------------------------------------------
  // GRAFIK DISTRIBUSI LEAD TIME
  // --------------------------------------------------------

  const leadTimeChartData: Data[] = [
    {
      type: "histogram",

      // PostgreSQL sudah mengelompokkan frekuensi
      // setiap nilai lead time.
      x: leadTimeData.map((item) => item.leadTime),
      y: leadTimeData.map((item) => item.count),

      // Jumlahkan frekuensi dalam setiap bin histogram.
      histfunc: "sum",
      nbinsx: 24,

      marker: {
        color: "#168b83",
        line: { color: "#ffffff", width: 0.5 },
      },

      hovertemplate:
        "Lead time: %{x} hari<br>Jumlah: %{y:,}<extra></extra>",

      name: "Jumlah pemesanan",
    },
  ];

  // --------------------------------------------------------
  // FILTER RESET
  // --------------------------------------------------------

  function resetFilters() {
    setSelectedHotel("all");
    setSelectedYear("all");
    setSelectedMarket("all");
    setSelectedStatus("all");
  }

  const activeFilters = [
    selectedHotel !== "all",
    selectedYear !== "all",
    selectedMarket !== "all",
    selectedStatus !== "all",
  ].filter(Boolean).length;

  // --------------------------------------------------------
  // RENDER: LOADING
  // --------------------------------------------------------

  if (loading) {
    return (
      <div className="dashboard-state">
        <div className="loading-dot" />

        <h2>Memuat analitik hotel dari Supabase...</h2>

        <p>
          Sistem sedang mengambil hasil analisis dari database.
        </p>
      </div>
    );
  }

  // --------------------------------------------------------
  // RENDER: ERROR
  // --------------------------------------------------------

  if (error || !dashboardData) {
    return (
      <div className="dashboard-state dashboard-error">
        <AlertCircle size={30} />

        <h2>Analitik tidak dapat dimuat</h2>

        <p>
          {error ?? "Data analitik belum tersedia dari Supabase."}
        </p>

        <p>
          Periksa koneksi database dan fungsi analitik Supabase.
        </p>
      </div>
    );
  }

  // --------------------------------------------------------
  // RENDER: DASHBOARD
  // --------------------------------------------------------

  return (
    <div className="page-stack">
      {/* INTRODUCTION */}

      <section className="overview-welcome">
        <div className="welcome-copy">
          <div className="eyebrow">
            PUSAT PEMANTAUAN HOTEL
          </div>

          <h2>Memahami bisnis hotel melalui data.</h2>

          <p>
            Pantau pola pemesanan, karakteristik tamu, dan dinamika harga
            melalui satu ruang analisis yang terintegrasi.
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
            <label htmlFor="hotel-filter">
              Jenis hotel
            </label>

            <select
              id="hotel-filter"
              value={selectedHotel}
              onChange={(event) => setSelectedHotel(event.target.value)}
            >
              <option value="all">
                Semua jenis hotel
              </option>

              {hotelOptions.map((hotel) => (
                <option key={hotel} value={hotel}>
                  {HOTEL_LABELS[hotel] ?? hotel}
                </option>
              ))}
            </select>
          </div>

          <div className="filter-field">
            <label htmlFor="year-filter">
              Tahun kedatangan
            </label>

            <select
              id="year-filter"
              value={selectedYear}
              onChange={(event) => setSelectedYear(event.target.value)}
            >
              <option value="all">
                Semua tahun
              </option>

              {yearOptions.map((year) => (
                <option key={year} value={year}>
                  {year}
                </option>
              ))}
            </select>
          </div>

          <div className="filter-field">
            <label htmlFor="market-filter">
              Segmen pasar
            </label>

            <select
              id="market-filter"
              value={selectedMarket}
              onChange={(event) => setSelectedMarket(event.target.value)}
            >
              <option value="all">
                Semua segmen pasar
              </option>

              {marketOptions.map((market) => (
                <option key={market} value={market}>
                  {MARKET_LABELS[market] ?? market}
                </option>
              ))}
            </select>
          </div>

          <div className="filter-field">
            <label htmlFor="status-filter">
              Status reservasi
            </label>

            <select
              id="status-filter"
              value={selectedStatus}
              onChange={(event) => setSelectedStatus(event.target.value)}
            >
              <option value="all">
                Semua status
              </option>

              {statusOptions.map((status) => (
                <option key={status} value={status}>
                  {STATUS_LABELS[status] ?? status}
                </option>
              ))}
            </select>
          </div>
        </div>
      </section>

      {/* KPI */}

      <div className="section-heading">
        <div>
          <h2>Indikator utama</h2>

          <p>
            Ringkasan metrik berdasarkan{" "}
            {formatNumber(metrics.totalBookings)} pemesanan yang sesuai
            dengan filter.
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
          description="Jumlah seluruh observasi pemesanan"
          icon={CalendarDays}
          tone="teal"
        />

        <MetricCard
          label="Tingkat Pembatalan"
          value={formatPercent(metrics.cancellationRate)}
          description="Proporsi pemesanan dengan status dibatalkan"
          icon={Percent}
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
          label="Rata-rata Tarif Harian"
          value={formatDecimal(metrics.averageAdr)}
          description="Rata-rata ADR valid; satuan mengikuti sumber"
          icon={Banknote}
          tone="violet"
        />

        <MetricCard
          label="Rata-rata Lama Menginap"
          value={
            metrics.averageLengthOfStay === null
              ? "—"
              : `${formatAverage(metrics.averageLengthOfStay)} malam`
          }
          description="Rata-rata malam pada reservasi Check-Out"
          icon={Moon}
          tone="teal"
        />

        <MetricCard
          label="Total Tamu Tercatat"
          value={formatNumber(metrics.totalGuests)}
          description="Akumulasi tamu pada reservasi dengan data valid"
          icon={Users}
          tone="blue"
        />
      </section>

      {/* CHARTS */}

      <div className="section-heading">
        <div>
          <h2>Eksplorasi data</h2>

          <p>
            Visualisasi yang diperbarui mengikuti filter analisis.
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
          title="Komposisi Status Reservasi"
          subtitle="Proporsi seluruh status pemesanan dalam data terfilter."
        >
          <PlotlyChart
            data={statusChartData}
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
          title="Perbandingan Volume Pemesanan Hotel"
          subtitle="Jumlah pemesanan pada setiap jenis hotel."
        >
          <PlotlyChart
            data={hotelChartData}
            layout={{
              ...chartLayout,
              showlegend: false,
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
          title="Distribusi Waktu Tunggu Pemesanan"
          subtitle="Distribusi lead time dalam satuan hari."
        >
          <PlotlyChart
            data={leadTimeChartData}
            layout={{
              ...chartLayout,
              showlegend: false,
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
      </section>

      {/* INSIGHTS */}

      <div className="section-heading">
        <div>
          <h2>Ringkasan temuan</h2>

          <p>
            Temuan deskriptif berdasarkan hasil perhitungan data.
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
                Berdasarkan jumlah pemesanan bulanan.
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
                  : "Tidak ada data tanggal yang dapat dianalisis."}
              </p>
            </div>
          </div>
        </div>

        <div className="panel">
          <div className="panel-header">
            <div>
              <h2 className="panel-title">
                Jenis Hotel dengan Pemesanan Terbanyak
              </h2>

              <p className="panel-subtitle">
                Perbandingan jumlah pemesanan berdasarkan jenis hotel.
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
                {dominantHotel?.hotel ?? "Data tidak tersedia"}
              </h3>

              <p>
                {dominantHotel
                  ? `${formatNumber(dominantHotel.count)} pemesanan berdasarkan filter aktif.`
                  : "Tidak ada data hotel yang dapat dibandingkan."}
              </p>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
