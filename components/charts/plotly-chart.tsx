"use client";

import dynamic from "next/dynamic";
import type { Data, Layout, Config } from "plotly.js";

const Plot = dynamic(() => import("react-plotly.js"), {
  ssr: false,
  loading: () => (
    <div className="plot-loading">
      <span className="loading-dot" />
      Menyiapkan visualisasi...
    </div>
  ),
});

type PlotlyChartProps = {
  data: Data[];
  layout?: Partial<Layout>;
  config?: Partial<Config>;
};

export default function PlotlyChart({
  data,
  layout,
  config,
}: PlotlyChartProps) {
  return (
    <div className="plotly-canvas">
      <Plot
        data={data}
        layout={{
          autosize: true,
          paper_bgcolor: "transparent",
          plot_bgcolor: "transparent",
          font: {
            family: "Inter, Arial, sans-serif",
            size: 10,
            color: "#72828c",
          },
          margin: {
            l: 42,
            r: 16,
            t: 16,
            b: 48,
          },
          ...layout,
        }}
        config={{
          responsive: true,
          displaylogo: false,
          ...config,
        }}
        useResizeHandler
        style={{
          width: "100%",
          height: "100%",
        }}
      />
    </div>
  );
}