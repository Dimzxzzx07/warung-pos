"use client";

import { Line } from "react-chartjs-2";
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

// Registrasi sekali untuk seluruh aplikasi
let registered = false;
export function ensureChartRegistered() {
  if (!registered) {
    ChartJS.register(
      CategoryScale,
      LinearScale,
      PointElement,
      LineElement,
      BarElement,
      ArcElement,
      Filler,
      Tooltip,
      Legend
    );
    registered = true;
  }
}

export const CHART_COLORS = [
  "#059669",
  "#0ea5e9",
  "#f59e0b",
  "#8b5cf6",
  "#ef4444",
  "#14b8a6",
  "#ec4899",
  "#84cc16",
];

/** Grafik garis kecil untuk dashboard. */
export function MiniChart({ labels, values }: { labels: string[]; values: number[] }) {
  ensureChartRegistered();
  return (
    <div className="h-52">
      <Line
        data={{
          labels,
          datasets: [
            {
              label: "Penghasilan",
              data: values,
              borderColor: "#059669",
              backgroundColor: "rgba(5,150,105,0.10)",
              fill: true,
              tension: 0.4,
              borderWidth: 2.5,
              pointRadius: 3,
              pointBackgroundColor: "#059669",
            },
          ],
        }}
        options={{
          responsive: true,
          maintainAspectRatio: false,
          plugins: {
            legend: { display: false },
            tooltip: {
              callbacks: {
                label: (ctx) => "Rp" + Number(ctx.parsed.y).toLocaleString("id-ID"),
              },
            },
          },
          scales: {
            x: { grid: { display: false }, ticks: { font: { size: 10 } } },
            y: {
              border: { display: false },
              ticks: {
                font: { size: 10 },
                callback: (v) => {
                  const n = Number(v);
                  return n >= 1000000 ? (n / 1000000).toFixed(1) + "jt" : n >= 1000 ? Math.round(n / 1000) + "rb" : n;
                },
              },
            },
          },
        }}
      />
    </div>
  );
}
