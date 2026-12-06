
"use client";

import { useEffect, useState } from "react";

import {
  fetchOverviewDashboard,
  type OverviewDashboardData,
} from "@/lib/data/bookings";

export default function SupabaseTestPage() {
  const [data, setData] = useState<OverviewDashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    async function testRPC() {
      try {
        const result = await fetchOverviewDashboard({
          hotel: null,
          year: null,
          market: null,
          status: null,
        });

        if (active) {
          setData(result);
        }
      } catch (err) {
        if (active) {
          setError(
            err instanceof Error
              ? err.message
              : "Gagal memanggil Supabase RPC.",
          );
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    void testRPC();

    return () => {
      active = false;
    };
  }, []);

  if (loading) {
    return <main className="p-8">Menguji Supabase RPC...</main>;
  }

  if (error) {
    return (
      <main className="p-8 space-y-3">
        <h1 className="text-2xl font-bold text-red-600">
          RPC gagal
        </h1>
        <p>{error}</p>
      </main>
    );
  }

  if (!data) return null;

  const numberFormat = new Intl.NumberFormat("id-ID", {
    maximumFractionDigits: 2,
  });

  return (
    <main className="min-h-screen p-8 space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-green-600">
          Supabase RPC Berhasil!
        </h1>
        <p>Data analitik berhasil diterima dari PostgreSQL.</p>
      </div>

      <section className="grid grid-cols-2 md:grid-cols-3 gap-4">
        <div className="border rounded-lg p-4">
          <p>Total Dataset</p>
          <strong>{numberFormat.format(data.datasetRowCount)}</strong>
        </div>

        <div className="border rounded-lg p-4">
          <p>Total Pemesanan</p>
          <strong>
            {numberFormat.format(data.metrics.totalBookings)}
          </strong>
        </div>

        <div className="border rounded-lg p-4">
          <p>Tingkat Pembatalan</p>
          <strong>
            {data.metrics.cancellationRate === null
              ? "—"
              : `${numberFormat.format(data.metrics.cancellationRate)}%`}
          </strong>
        </div>

        <div className="border rounded-lg p-4">
          <p>Pemesanan Selesai</p>
          <strong>
            {numberFormat.format(data.metrics.completedBookings)}
          </strong>
        </div>

        <div className="border rounded-lg p-4">
          <p>Rata-rata ADR</p>
          <strong>
            {data.metrics.averageAdr === null
              ? "—"
              : numberFormat.format(data.metrics.averageAdr)}
          </strong>
        </div>

        <div className="border rounded-lg p-4">
          <p>Total Tamu</p>
          <strong>
            {numberFormat.format(data.metrics.totalGuests)}
          </strong>
        </div>
      </section>

      <section className="border rounded-lg p-4 space-y-2">
        <h2 className="font-bold">Data visualisasi diterima</h2>
        <p>Periode bulanan: {data.monthlyData.length}</p>
        <p>Status reservasi: {data.statusData.length}</p>
        <p>Jenis hotel: {data.hotelData.length}</p>
        <p>Nilai lead time: {data.leadTimeCounts.length}</p>
      </section>
    </main>
  );
}
