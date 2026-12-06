
"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { ReactNode } from "react";
import type { Data, Layout } from "plotly.js";

import {
  Banknote,
  Calculator,
  TrendingUp,
  Hotel,
  Moon,
  Database,
  Filter,
  RotateCcw,
  Lightbulb,
  AlertCircle,
  BarChart3,
  Users,
} from "lucide-react";

import MetricCard from "@/components/dashboard/metric-card";
import PlotlyChart from "@/components/charts/plotly-chart";

import {
  formatNumber,
  formatDecimal,
  formatAverage,
} from "@/lib/analytics/overview";

import {
  fetchRevenuePricingDashboard,
  subscribeToBookingInserts,
  removeBookingSubscription,
} from "@/lib/data/bookings";

import type {
  RevenuePricingFilters,
  RevenuePricingDashboardData,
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

const STATUS_LABELS: Record<string, string> = {
  "Check-Out": "Selesai",
  Canceled: "Dibatalkan",
  "No-Show": "Tidak hadir",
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

function formatValue(value: number | null): string {
  return value === null ? "—" : formatDecimal(value);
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

export default function RevenuePricingDashboard() {
  const [dashboard, setDashboard] =
    useState<RevenuePricingDashboardData | null>(null);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // --------------------------------------------------------
  // FILTER STATE
  // --------------------------------------------------------

  const [selectedHotel, setSelectedHotel] = useState("all");
  const [selectedYear, setSelectedYear] = useState("all");
  const [selectedMarket, setSelectedMarket] = useState("all");
  const [selectedCustomer, setSelectedCustomer] = useState("all");
  const [selectedStatus, setSelectedStatus] = useState("all");

  const filters = useMemo<RevenuePricingFilters>(
    () => ({
      hotel: selectedHotel === "all" ? null : selectedHotel,
      year: selectedYear === "all" ? null : Number(selectedYear),
      market: selectedMarket === "all" ? null : selectedMarket,
      customer: selectedCustomer === "all" ? null : selectedCustomer,
      status: selectedStatus === "all" ? null : selectedStatus,
    }),
    [
      selectedHotel,
      selectedYear,
      selectedMarket,
      selectedCustomer,
      selectedStatus,
    ],
  );

  // Menyimpan filter terbaru untuk kebutuhan Realtime.
  const filtersRef = useRef(filters);
  filtersRef.current = filters;

  // --------------------------------------------------------
  // FETCH DATA DARI SUPABASE
  // --------------------------------------------------------

  const loadDashboard = useCallback(
    async (activeFilters: RevenuePricingFilters) => {
      try {
        setLoading(true);
        setError(null);

        const result =
          await fetchRevenuePricingDashboard(activeFilters);

        setDashboard(result);
      } catch (err) {
        setError(
          err instanceof Error
            ? err.message
            : "Terjadi kesalahan saat mengambil analisis Revenue & Pricing.",
        );
      } finally {
        setLoading(false);
      }
    },
    [],
  );

  // Memuat ulang ketika filter berubah.
  useEffect(() => {
    void loadDashboard(filters);

  }, [filters, loadDashboard]);

  // --------------------------------------------------------
  // SUPABASE REALTIME
  // --------------------------------------------------------

  useEffect(() => {
    let refreshTimer: ReturnType<typeof setTimeout> | null = null;

    const channel = subscribeToBookingInserts(
      () => {
        // Menggabungkan beberapa event INSERT agar tidak
        // memicu terlalu banyak permintaan RPC.
        if (refreshTimer) {
          clearTimeout(refreshTimer);
        }

        refreshTimer = setTimeout(() => {
          void loadDashboard(filtersRef.current);
        }, 350);
      },
      "revenue-pricing-bookings-inserts",
    );

    return () => {
      if (refreshTimer) {
        clearTimeout(refreshTimer);
      }

      void removeBookingSubscription(channel);
    };
  }, [loadDashboard]);

  // --------------------------------------------------------
  // FILTER OPTIONS DARI SUPABASE
  // --------------------------------------------------------

  const filterOptions = dashboard?.filterOptions;

  const hotelOptions = filterOptions?.hotels ?? [];
  const yearOptions = filterOptions?.years ?? [];
  const marketOptions = filterOptions?.markets ?? [];
  const customerOptions = filterOptions?.customers ?? [];
  const statusOptions = filterOptions?.statuses ?? [];

  // --------------------------------------------------------
  // DATA HASIL RPC
  // --------------------------------------------------------

  const metrics = dashboard?.metrics;

  const monthlyData = useMemo(() => {
    return (dashboard?.monthlyData ?? [])
      .slice()
      .sort((a, b) => a.year - b.year || a.month - b.month)
      .map((item) => ({
        ...item,
        label: new Intl.DateTimeFormat("id-ID", {
          month: "short",
          year: "numeric",
        }).format(new Date(item.year, item.month - 1, 1)),
      }));
  }, [dashboard?.monthlyData]);

  const hotelData = useMemo(
    () =>
      (dashboard?.hotelData ?? [])
        .map((item) => ({
          ...item,
          label: displayLabel(item.hotel, HOTEL_LABELS),
        }))
        .sort((a, b) => b.averageAdr - a.averageAdr),
    [dashboard?.hotelData],
  );

  const marketData = useMemo(
    () =>
      (dashboard?.marketData ?? [])
        .map((item) => ({
          ...item,
          label: displayLabel(item.market, MARKET_LABELS),
        }))
        .sort((a, b) => b.averageAdr - a.averageAdr),
    [dashboard?.marketData],
  );

  const customerData = useMemo(
    () =>
      (dashboard?.customerData ?? [])
        .map((item) => ({
          ...item,
          label: displayLabel(item.customer, CUSTOMER_LABELS),
        }))
        .sort((a, b) => b.averageAdr - a.averageAdr),
    [dashboard?.customerData],
  );

  // --------------------------------------------------------
  // ESTIMASI NILAI PEMESANAN SELESAI PER BULAN
  // --------------------------------------------------------

  const estimatedValueMonthlyData = useMemo(
    () =>
      monthlyData.filter(
        (item) =>
          item.cityEstimatedValue > 0 ||
          item.resortEstimatedValue > 0,
      ),
    [monthlyData],
  );

  // --------------------------------------------------------
  // INSIGHT
  // --------------------------------------------------------

  const highestValueMonth = estimatedValueMonthlyData.reduce<
    (typeof estimatedValueMonthlyData)[number] | null
  >(
    (best, current) =>
      current.totalEstimatedValue >
      (best?.totalEstimatedValue ?? 0)
        ? current
        : best,
    null,
  );

  const highestAdrMarket = marketData[0] ?? null;
  const highestAdrHotel = hotelData[0] ?? null;
  const highestAdrCustomer = customerData[0] ?? null;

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
  // TREN ADR BULANAN
  // --------------------------------------------------------

  const cityMonthlyData = monthlyData.filter(
    (item) => item.cityAverageAdr !== null,
  );

  const resortMonthlyData = monthlyData.filter(
    (item) => item.resortAverageAdr !== null,
  );

  const trendAdrChartData: Data[] = [];

  if (cityMonthlyData.length > 0) {
    trendAdrChartData.push({
      type: "scatter",
      mode: "lines+markers",
      name: "Hotel Kota",
      x: cityMonthlyData.map((item) => item.label),
      y: cityMonthlyData.map((item) => item.cityAverageAdr as number),
      line: { color: COLORS.teal, width: 2.5 },
      marker: { size: 5 },
      hovertemplate:
        "%{x}<br>ADR: %{y:,.2f}<extra>Hotel Kota</extra>",
    });
  }

  if (resortMonthlyData.length > 0) {
    trendAdrChartData.push({
      type: "scatter",
      mode: "lines+markers",
      name: "Hotel Resor",
      x: resortMonthlyData.map((item) => item.label),
      y: resortMonthlyData.map(
        (item) => item.resortAverageAdr as number,
      ),
      line: { color: COLORS.blue, width: 2.5 },
      marker: { size: 5 },
      hovertemplate:
        "%{x}<br>ADR: %{y:,.2f}<extra>Hotel Resor</extra>",
    });
  }

  // --------------------------------------------------------
  // PERBANDINGAN ADR HOTEL
  // --------------------------------------------------------

  const hotelChartData: Data[] = [
    {
      type: "bar",
      orientation: "h",
      x: hotelData.map((item) => item.averageAdr),
      y: hotelData.map((item) => item.label),
      marker: {
        color: [COLORS.teal, COLORS.blue],
      },
      customdata: hotelData.map((item) => item.count),
      hovertemplate:
        "%{y}<br>Rata-rata ADR: %{x:,.2f}<br>Data valid: %{customdata:,}<extra></extra>",
    },
  ];

  // --------------------------------------------------------
  // ADR BERDASARKAN SEGMEN PASAR
  // --------------------------------------------------------

  const marketChartData: Data[] = [
    {
      type: "bar",
      orientation: "h",
      x: marketData.map((item) => item.averageAdr),
      y: marketData.map((item) => item.label),
      marker: {
        color: marketData.map((_, index) =>
          index === 0 ? COLORS.teal : COLORS.blue,
        ),
      },
      customdata: marketData.map((item) => item.count),
      hovertemplate:
        "%{y}<br>Rata-rata ADR: %{x:,.2f}<br>Data valid: %{customdata:,}<extra></extra>",
    },
  ];

  // --------------------------------------------------------
  // ESTIMASI NILAI PEMESANAN SELESAI PER BULAN
  // --------------------------------------------------------

  const estimatedValueChartData: Data[] = [
    {
      type: "bar",
      name: "Hotel Kota",
      x: estimatedValueMonthlyData.map((item) => item.label),
      y: estimatedValueMonthlyData.map(
        (item) => item.cityEstimatedValue,
      ),
      marker: { color: COLORS.teal },
      hovertemplate:
        "%{x}<br>Estimasi nilai: %{y:,.2f}<extra>Hotel Kota</extra>",
    },
    {
      type: "bar",
      name: "Hotel Resor",
      x: estimatedValueMonthlyData.map((item) => item.label),
      y: estimatedValueMonthlyData.map(
        (item) => item.resortEstimatedValue,
      ),
      marker: { color: COLORS.blue },
      hovertemplate:
        "%{x}<br>Estimasi nilai: %{y:,.2f}<extra>Hotel Resor</extra>",
    },
  ];

  // --------------------------------------------------------
  // ADR BERDASARKAN TIPE PELANGGAN
  // --------------------------------------------------------

  const customerChartData: Data[] = [
    {
      type: "bar",
      orientation: "h",
      x: customerData.map((item) => item.averageAdr),
      y: customerData.map((item) => item.label),
      marker: { color: COLORS.violet },
      customdata: customerData.map((item) => item.count),
      hovertemplate:
        "%{y}<br>Rata-rata ADR: %{x:,.2f}<br>Data valid: %{customdata:,}<extra></extra>",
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

  if (loading && !dashboard) {
    return (
      <div className="dashboard-state">
        <div className="loading-dot" />
        <h2>Memuat analisis harga...</h2>
        <p>Sistem sedang menyiapkan data ADR dan nilai pemesanan.</p>
      </div>
    );
  }

  // --------------------------------------------------------
  // ERROR
  // --------------------------------------------------------

  if (error && !dashboard) {
    return (
      <div className="dashboard-state dashboard-error">
        <AlertCircle size={30} />
        <h2>Analisis tidak dapat dimuat</h2>
        <p>{error}</p>
        <button
          type="button"
          className="filter-reset"
          onClick={() => void loadDashboard(filtersRef.current)}
        >
          <RotateCcw size={13} />
          Coba lagi
        </button>
      </div>
    );
  }

  if (!dashboard || !metrics) {
    return null;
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
            HOTEL INTELLIGENCE / PRICING
          </div>

          <h2>Memahami dinamika harga dan nilai pemesanan.</h2>

          <p>
            Analisis perubahan tarif harian, perbedaan karakteristik harga,
            dan estimasi nilai pemesanan berdasarkan data reservasi hotel.
          </p>
        </div>

        <div className="dataset-status">
          <div className="dataset-status-label">
            <Database size={13} />
            SUMBER DATA
          </div>

          <strong>Hotel Booking Demand</strong>

          <small>
            {formatNumber(dashboard.datasetRowCount)} baris dalam dataset
          </small>
        </div>
      </section>

      {/* FILTERS */}

      <section className="filter-panel">
        <div className="filter-panel-heading">
          <div className="filter-title">
            <Filter size={16} />
            <span>Filter analisis</span>
            <span className="filter-count">{activeFilters} aktif</span>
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
            <label htmlFor="pricing-hotel-filter">Jenis hotel</label>

            <select
              id="pricing-hotel-filter"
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
            <label htmlFor="pricing-year-filter">Tahun kedatangan</label>

            <select
              id="pricing-year-filter"
              value={selectedYear}
              onChange={(event) => setSelectedYear(event.target.value)}
            >
              <option value="all">Semua tahun</option>

              {yearOptions.map((year) => (
                <option key={year} value={String(year)}>
                  {year}
                </option>
              ))}
            </select>
          </div>

          <div className="filter-field">
            <label htmlFor="pricing-market-filter">Segmen pasar</label>

            <select
              id="pricing-market-filter"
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
            <label htmlFor="pricing-customer-filter">Tipe pelanggan</label>

            <select
              id="pricing-customer-filter"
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
            <label htmlFor="pricing-status-filter">Status reservasi</label>

            <select
              id="pricing-status-filter"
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

      {/* ERROR SAAT REFRESH */}

      {error && (
        <div className="dashboard-error">
          <AlertCircle size={16} />
          <span>{error}</span>
        </div>
      )}

      {/* KPI */}

      <div className="section-heading">
        <div>
          <h2>Indikator utama harga</h2>
          <p>
            Metrik dihitung berdasarkan{" "}
            {formatNumber(metrics.totalBookings)} observasi yang sesuai
            dengan filter aktif.
          </p>
        </div>

        <span className="section-tag">6 METRIK UTAMA</span>
      </div>

      <section className="metrics-grid">
        <MetricCard
          label="Rata-rata ADR"
          value={formatValue(metrics.averageAdr)}
          description="Rata-rata ADR dari data bernilai valid"
          icon={Banknote}
          tone="teal"
        />

        <MetricCard
          label="Median ADR"
          value={formatValue(metrics.medianAdr)}
          description="Nilai tengah ADR setelah diurutkan"
          icon={BarChart3}
          tone="blue"
        />

        <MetricCard
          label="Estimasi Nilai Pemesanan Selesai"
          value={formatValue(metrics.estimatedCompletedValue)}
          description={`${formatNumber(metrics.completedValueCount)} reservasi selesai dengan ADR dan lama menginap valid`}
          icon={Calculator}
          tone="violet"
        />

        <MetricCard
          label="ADR Tertinggi"
          value={formatValue(metrics.highestAdr)}
          description="Nilai ADR tertinggi dalam data terfilter"
          icon={TrendingUp}
          tone="amber"
        />

        <MetricCard
          label="Rata-rata Lama Menginap"
          value={
            metrics.averageLengthOfStay === null
              ? "—"
              : `${formatAverage(metrics.averageLengthOfStay)} malam`
          }
          description="Rata-rata total malam pada reservasi terfilter"
          icon={Moon}
          tone="teal"
        />

        <MetricCard
          label="Data ADR Valid"
          value={formatNumber(metrics.validAdrCount)}
          description="Jumlah observasi dengan ADR numerik dan tidak negatif"
          icon={Database}
          tone="blue"
        />
      </section>

      {/* CHARTS */}

      <div className="section-heading">
        <div>
          <h2>Eksplorasi harga dan nilai pemesanan</h2>
          <p>
            Visualisasi diperbarui mengikuti filter analisis yang dipilih.
          </p>
        </div>

        <span className="section-tag">ANALISIS HISTORIS</span>
      </div>

      <section className="charts-grid">
        <ChartPanel
          title="Perkembangan Rata-rata ADR"
          subtitle="Perubahan tarif harian rata-rata setiap bulan berdasarkan jenis hotel."
        >
          <PlotlyChart
            data={trendAdrChartData}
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
                title: { text: "Rata-rata ADR" },
              },
            }}
          />
        </ChartPanel>

        <ChartPanel
          title="Perbandingan Rata-rata ADR Hotel"
          subtitle="Perbandingan rata-rata tarif harian Hotel Kota dan Hotel Resor."
        >
          <PlotlyChart
            data={hotelChartData}
            layout={{
              ...chartLayout,
              xaxis: {
                ...commonAxis,
                title: { text: "Rata-rata ADR" },
              },
              yaxis: {
                ...commonAxis,
                automargin: true,
              },
              margin: { l: 110, r: 20, t: 15, b: 45 },
            }}
          />
        </ChartPanel>

        <ChartPanel
          title="Rata-rata ADR Berdasarkan Segmen Pasar"
          subtitle="Perbandingan karakteristik tarif harian pada setiap segmen."
        >
          <PlotlyChart
            data={marketChartData}
            layout={{
              ...chartLayout,
              xaxis: {
                ...commonAxis,
                title: { text: "Rata-rata ADR" },
              },
              yaxis: {
                ...commonAxis,
                automargin: true,
              },
              margin: { l: 170, r: 20, t: 15, b: 45 },
            }}
          />
        </ChartPanel>

        <ChartPanel
          title="Estimasi Nilai Pemesanan Selesai per Bulan"
          subtitle="Estimasi ADR × total malam, hanya untuk reservasi berstatus Check-Out."
        >
          <PlotlyChart
            data={estimatedValueChartData}
            layout={{
              ...chartLayout,
              barmode: "stack",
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
                title: { text: "Estimasi nilai pemesanan" },
              },
            }}
          />
        </ChartPanel>

        <ChartPanel
          title="Rata-rata ADR Berdasarkan Tipe Pelanggan"
          subtitle="Perbandingan nilai tarif harian untuk setiap tipe pelanggan."
        >
          <PlotlyChart
            data={customerChartData}
            layout={{
              ...chartLayout,
              xaxis: {
                ...commonAxis,
                title: { text: "Rata-rata ADR" },
              },
              yaxis: {
                ...commonAxis,
                automargin: true,
              },
              margin: { l: 135, r: 20, t: 15, b: 45 },
            }}
          />
        </ChartPanel>
      </section>

      {/* INSIGHTS */}

      <div className="section-heading">
        <div>
          <h2>Ringkasan temuan</h2>
          <p>
            Temuan deskriptif yang dihasilkan dari perhitungan data terfilter.
          </p>
        </div>
      </div>

      <section className="bottom-grid">
        <div className="panel">
          <div className="panel-header">
            <div>
              <h2 className="panel-title">
                Periode dengan Estimasi Nilai Tertinggi
              </h2>
              <p className="panel-subtitle">
                Berdasarkan reservasi yang telah berstatus Check-Out.
              </p>
            </div>

            <div className="panel-icon-button">
              <TrendingUp size={17} />
            </div>
          </div>

          <div className="insight-content">
            <div className="insight-icon">
              <Banknote size={19} />
            </div>

            <div>
              <h3>
                {highestValueMonth
                  ? highestValueMonth.label
                  : "Data tidak tersedia"}
              </h3>

              <p>
                {highestValueMonth
                  ? `Estimasi nilai pemesanan sebesar ${formatDecimal(highestValueMonth.totalEstimatedValue)} berdasarkan filter aktif.`
                  : "Tidak ada reservasi selesai dengan data ADR dan lama menginap yang valid."}
              </p>
            </div>
          </div>
        </div>

        <div className="panel">
          <div className="panel-header">
            <div>
              <h2 className="panel-title">
                Segmen dengan Rata-rata ADR Tertinggi
              </h2>
              <p className="panel-subtitle">
                Berdasarkan rata-rata ADR setiap segmen pasar.
              </p>
            </div>

            <div className="panel-icon-button">
              <Lightbulb size={17} />
            </div>
          </div>

          <div className="insight-content">
            <div className="data-note-icon">
              <BarChart3 size={19} />
            </div>

            <div>
              <h3>
                {highestAdrMarket?.label ?? "Data tidak tersedia"}
              </h3>

              <p>
                {highestAdrMarket
                  ? `Rata-rata ADR ${formatDecimal(highestAdrMarket.averageAdr)} dari ${formatNumber(highestAdrMarket.count)} observasi valid.`
                  : "Tidak ada data ADR segmen pasar yang dapat dibandingkan."}
              </p>
            </div>
          </div>
        </div>

        <div className="panel">
          <div className="panel-header">
            <div>
              <h2 className="panel-title">
                Jenis Hotel dengan ADR Tertinggi
              </h2>
              <p className="panel-subtitle">
                Berdasarkan perbandingan rata-rata ADR.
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
                {highestAdrHotel?.label ?? "Data tidak tersedia"}
              </h3>

              <p>
                {highestAdrHotel
                  ? `Rata-rata ADR ${formatDecimal(highestAdrHotel.averageAdr)} dari ${formatNumber(highestAdrHotel.count)} observasi valid.`
                  : "Tidak ada data hotel yang dapat dibandingkan."}
              </p>
            </div>
          </div>
        </div>

        <div className="panel">
          <div className="panel-header">
            <div>
              <h2 className="panel-title">
                Tipe Pelanggan dengan ADR Tertinggi
              </h2>
              <p className="panel-subtitle">
                Berdasarkan rata-rata tarif harian setiap tipe pelanggan.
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
                {highestAdrCustomer?.label ?? "Data tidak tersedia"}
              </h3>

              <p>
                {highestAdrCustomer
                  ? `Rata-rata ADR ${formatDecimal(highestAdrCustomer.averageAdr)} dari ${formatNumber(highestAdrCustomer.count)} observasi valid.`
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
            <h3 className="panel-title">Catatan metodologi</h3>

            <p className="panel-subtitle">
              ADR merupakan tarif harian rata-rata sebagaimana tercatat
              dalam dataset. Estimasi nilai pemesanan dihitung menggunakan
              ADR × total malam menginap dan hanya mencakup reservasi
              berstatus Check-Out dengan data yang valid. Perhitungan ini
              bukan pendapatan aktual, tidak memperhitungkan seluruh
              komponen transaksi, dan satuan nilainya mengikuti sumber data.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
