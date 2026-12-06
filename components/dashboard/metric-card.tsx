import type { LucideIcon } from "lucide-react";

type MetricCardProps = {
  label: string;
  value: string;
  description: string;
  icon: LucideIcon;
  tone?: "teal" | "blue" | "violet" | "amber";
};

export default function MetricCard({
  label,
  value,
  description,
  icon: Icon,
  tone = "teal",
}: MetricCardProps) {
  return (
    <article className="metric-card">
      <div className="metric-card-top">
        <span className="metric-label">{label}</span>
        <span className={`metric-icon metric-icon-${tone}`}>
          <Icon size={19} strokeWidth={1.8} />
        </span>
      </div>

      <div className="metric-value">{value}</div>
      <p className="metric-description">{description}</p>
    </article>
  );
}