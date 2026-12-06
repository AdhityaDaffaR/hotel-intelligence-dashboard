import type { LucideIcon } from "lucide-react";

type ChartPlaceholderProps = {
  title: string;
  subtitle: string;
  icon: LucideIcon;
};

export default function ChartPlaceholder({
  title,
  subtitle,
  icon: Icon,
}: ChartPlaceholderProps) {
  return (
    <section className="panel chart-panel">
      <div className="panel-header">
        <div>
          <h2 className="panel-title">{title}</h2>
          <p className="panel-subtitle">{subtitle}</p>
        </div>
        <button
          type="button"
          className="panel-icon-button"
          aria-label={`Informasi ${title}`}
          title={title}
        >
          <Icon size={18} />
        </button>
      </div>

      <div className="chart-empty">
        <div className="chart-empty-icon">
          <Icon size={25} strokeWidth={1.6} />
        </div>
        <h3>Visualisasi sedang disiapkan</h3>
        <p>
          Grafik akan menampilkan hasil analisis dari dataset pemesanan hotel
          setelah proses pengolahan data selesai.
        </p>
      </div>
    </section>
  );
}