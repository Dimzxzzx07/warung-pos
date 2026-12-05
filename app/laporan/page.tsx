"use client";

import { useMemo, useState } from "react";
import { Bar, Line, Pie, Doughnut, Scatter } from "react-chartjs-2";
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  ArcElement,
  Filler,
  Tooltip,
  Legend,
} from "chart.js";
/* eslint-disable @typescript-eslint/no-explicit-any */

import { useStore } from "@/lib/store";
import {
  lastNDaysSeries,
  cumulativeSeries,
  methodShare,
  productStats,
  scatterByHour,
} from "@/lib/stats";
import { rupiah } from "@/lib/format";
import { CHART_COLORS, ensureChartRegistered } from "@/components/MiniChart";
import { BarChart3, Info } from "lucide-react";

/* eslint-disable @typescript-eslint/no-explicit-any */

ensureChartRegistered();

const rupiahShort = (n: number) => {
  if (Math.abs(n) >= 1000000) return (n / 1000000).toFixed(1) + "jt";
  if (Math.abs(n) >= 1000) return Math.round(n / 1000) + "rb";
  return String(n);
};

function Card({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle: string;
  children: React.ReactNode;
}) {
  return (
    <div className="rounded-2xl border border-zinc-200 bg-white p-4 shadow-sm">
      <h2 className="text-sm font-bold text-zinc-900">{title}</h2>
      <p className="mb-3 text-[11px] text-zinc-400">{subtitle}</p>
      {children}
    </div>
  );
}

export default function LaporanPage() {
  const { transactions, products } = useStore();
  const [range, setRange] = useState<7 | 14 | 30>(7);

  const daySeries = useMemo(() => lastNDaysSeries(transactions, range), [transactions, range]);
  const cumSeries = useMemo(() => cumulativeSeries(transactions, range), [transactions, range]);
  const share = useMemo(() => methodShare(transactions), [transactions]);
  const prodStats = useMemo(() => productStats(transactions, products), [transactions, products]);
  const scatter = useMemo(() => scatterByHour(transactions), [transactions]);

  const hasData = transactions.some((t) => t.status === "paid");

  const topRevenue = prodStats.slice(0, 8);
  const topQty = [...prodStats].sort((a, b) => b.qty - a.qty).slice(0, 6);

  // BAR (horizontal) — pendapatan per produk
  const barData = {
    labels: topRevenue.map((p) => p.name),
    datasets: [
      {
        label: "Pendapatan",
        data: topRevenue.map((p) => p.revenue),
        backgroundColor: CHART_COLORS[0],
        borderRadius: 6,
      },
    ],
  };

  // COLUMN (vertikal) — penghasilan per hari
  const columnData = {
    labels: daySeries.labels,
    datasets: [
      {
        label: "Penghasilan/hari",
        data: daySeries.values,
        backgroundColor: "#0ea5e9",
        borderRadius: 5,
      },
    ],
  };

  // LINE — tren penghasilan
  const lineData = {
    labels: daySeries.labels,
    datasets: [
      {
        label: "Tren penghasilan",
        data: daySeries.values,
        borderColor: "#059669",
        backgroundColor: "#059669",
        tension: 0.4,
        borderWidth: 2.5,
        pointRadius: 2,
      },
    ],
  };

  // PIE — metode pembayaran
  const pieData = {
    labels: share.labels,
    datasets: [
      {
        data: share.values,
        backgroundColor: CHART_COLORS.slice(0, 4),
        borderColor: "#ffffff",
        borderWidth: 2,
      },
    ],
  };

  // DOUGHNUT — produk terlaris (jumlah terjual)
  const doughnutData = {
    labels: topQty.map((p) => p.name),
    datasets: [
      {
        data: topQty.map((p) => p.qty),
        backgroundColor: CHART_COLORS.slice(0, Math.max(3, topQty.length)),
        borderColor: "#ffffff",
        borderWidth: 2,
      },
    ],
  };

  // SCATTER — jam vs nominal transaksi
  const scatterData = {
    datasets: [
      {
        label: "Transaksi",
        data: scatter,
        backgroundColor: "rgba(139,92,246,0.65)",
        pointRadius: 5,
      },
    ],
  };

  // AREA — akumulasi penghasilan
  const areaData = {
    labels: cumSeries.labels,
    datasets: [
      {
        label: "Penghasilan kumulatif",
        data: cumSeries.values,
        borderColor: "#f59e0b",
        backgroundColor: "rgba(245,158,11,0.14)",
        fill: true,
        tension: 0.35,
        borderWidth: 2.5,
        pointRadius: 0,
      },
    ],
  };

  const sharedAxisOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: { display: false },
      tooltip: {
        callbacks: { label: (ctx: any) => rupiah(Number(ctx.parsed.y ?? 0)) },
      },
    },
    scales: {
      x: { grid: { display: false }, ticks: { font: { size: 10 }, maxRotation: 0, autoSkipPadding: 12 } },
      y: {
        border: { display: false },
        ticks: { font: { size: 10 }, callback: (v: string | number) => rupiahShort(Number(v)) },
      },
    },
  } as const;

  const pieOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: { position: "bottom" as const, labels: { font: { size: 11 } } },
      tooltip: {
        callbacks: { label: (ctx: any) => `${ctx.label}: ${rupiah(Number(ctx.parsed))}` },
      },
    },
  };

  const scatterOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: { display: false },
      tooltip: {
        callbacks: {
          label: (ctx: any) =>
            `Jam ${ctx.parsed.x}:00 — ${rupiah(ctx.parsed.y)}`,
        },
      },
    },
    scales: {
      x: {
        min: 0,
        max: 23,
        title: { display: true, text: "Jam (0-23)", font: { size: 10 } },
        ticks: { stepSize: 3, font: { size: 10 } },
        grid: { color: "rgba(0,0,0,0.04)" },
      },
      y: {
        title: { display: true, text: "Nominal (Rp)", font: { size: 10 } },
        ticks: { font: { size: 10 }, callback: (v: any) => rupiahShort(Number(v)) },
        grid: { color: "rgba(0,0,0,0.04)" },
      },
    },
  } as const;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-zinc-900">Laporan Grafik</h1>
          <p className="mt-1 text-sm text-zinc-500">
            Bar, column, line, pie, doughnut, scatter, dan area — semuanya dari data penjualan nyata.
          </p>
        </div>
        <div className="flex gap-1 rounded-xl border border-zinc-200 bg-white p-1 shadow-sm">
          {([7, 14, 30] as const).map((r) => (
            <button
              key={r}
              onClick={() => setRange(r)}
              className={`rounded-lg px-3.5 py-2 text-xs font-bold transition ${
                range === r ? "bg-emerald-600 text-white" : "text-zinc-500 hover:bg-zinc-50"
              }`}
            >
              {r} hari
            </button>
          ))}
        </div>
      </div>

      {!hasData ? (
        <div className="flex flex-col items-center gap-3 rounded-2xl border border-dashed border-zinc-300 px-6 py-16 text-center">
          <BarChart3 size={40} className="text-zinc-300" />
          <p className="text-sm font-semibold text-zinc-600">Belum ada data penjualan</p>
          <p className="max-w-sm text-xs text-zinc-400">
            Grafik akan terisi otomatis setelah ada transaksi di halaman Kasir. Atau isi data contoh
            dari halaman Pengaturan untuk melihat tampilan laporan.
          </p>
        </div>
      ) : (
        <div className="grid gap-4 lg:grid-cols-2">
          <Card title="Bar — Pendapatan per Produk" subtitle="Diagram batang horizontal, 8 produk teratas sepanjang waktu">
            <div className="h-72">
              <Bar
                data={barData}
                options={{
                  indexAxis: "y" as const,
                  responsive: true,
                  maintainAspectRatio: false,
                  plugins: {
                    legend: { display: false },
                    tooltip: {
                      callbacks: {
                        label: (ctx: any) => rupiah(Number(ctx.parsed.x ?? 0)),
                      },
                    },
                  },
                  scales: {
                    x: {
                      border: { display: false },
                      ticks: { font: { size: 10 }, callback: (v: string | number) => rupiahShort(Number(v)) },
                    },
                    y: { grid: { display: false }, ticks: { font: { size: 9 } } },
                  },
                }}
              />
            </div>
          </Card>

          <Card title={`Column — Penghasilan ${range} Hari`} subtitle="Diagram kolom vertikal per hari">
            <div className="h-72">
              <Bar data={columnData} options={sharedAxisOptions} />
            </div>
          </Card>

          <Card title={`Line — Tren Penghasilan ${range} Hari`} subtitle="Garis tren penghasilan harian">
            <div className="h-72">
              <Line data={lineData} options={sharedAxisOptions} />
            </div>
          </Card>

          <Card title={`Area — Akumulasi Penghasilan ${range} Hari`} subtitle="Total penghasilan berjalan (kumulatif)">
            <div className="h-72">
              <Line data={areaData} options={sharedAxisOptions} />
            </div>
          </Card>

          <Card title="Pie — Porsi Metode Pembayaran" subtitle="Berdasarkan nilai transaksi">
            <div className="h-72">
              <Pie data={pieData} options={pieOptions} />
            </div>
          </Card>

          <Card title="Doughnut — Produk Terlaris" subtitle="6 produk berdasarkan jumlah terjual">
            <div className="h-72">
              <Doughnut
                data={doughnutData}
                options={{
                  ...pieOptions,
                  plugins: {
                    ...pieOptions.plugins,
                    tooltip: {
                      callbacks: {
                        label: (ctx: { label: string; parsed: number }) => `${ctx.label}: ${ctx.parsed} pcs`,
                      },
                    },
                  },
                }}
              />
            </div>
          </Card>

          <div className="lg:col-span-2">
            <Card title="Scatter Plot — Jam Belanja vs Nominal" subtitle="Setiap titik = satu transaksi (sumbu X jam, sumbu Y nominal)">
              <div className="h-72">
                <Scatter data={scatterData} options={scatterOptions} />
              </div>
            </Card>
          </div>

          <div className="flex items-start gap-2 rounded-2xl bg-zinc-50 p-4 text-xs leading-relaxed text-zinc-500 lg:col-span-2">
            <Info size={14} className="mt-0.5 shrink-0 text-zinc-400" />
            <p>
              Bar = batang horizontal (pendapatan per produk). Column = kolom vertikal (penghasilan
              harian). Line & Area menampilkan tren dan akumulasi. Pie & Doughnut menampilkan
              proporsi metode pembayaran dan produk terlaris. Scatter memetakan jam belanja terhadap
              nominal transaksi — berguna untuk mengetahui jam ramai dan nilai belanja tipikal.
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
