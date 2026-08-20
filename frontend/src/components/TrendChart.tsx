import type { MonthlyTrendPoint } from '../api/types';
import { formatKm, formatPerKm } from '../formatters';

interface TrendChartProps {
  points: MonthlyTrendPoint[];
}

function linePath(values: Array<number | null | undefined>, maxValue: number, width: number, height: number): string {
  const step = values.length > 1 ? width / (values.length - 1) : width;
  let started = false;
  return values
    .map((value, index) => {
      if (value === null || value === undefined) return '';
      const x = index * step;
      const y = height - (value / maxValue) * height;
      const command = started ? 'L' : 'M';
      started = true;
      return `${command} ${x.toFixed(1)} ${y.toFixed(1)}`;
    })
    .filter(Boolean)
    .join(' ');
}

export function TrendChart({ points }: TrendChartProps) {
  const width = 620;
  const height = 170;
  const values = points.flatMap((point) => [point.running_cost_per_km ?? 0, point.total_cost_per_km ?? 0, point.total_trip_km ? point.total_trip_km / 100 : 0]);
  const maxValue = Math.max(...values, 1);
  const runningPath = linePath(points.map((point) => point.running_cost_per_km), maxValue, width, height);
  const totalPath = linePath(points.map((point) => point.total_cost_per_km), maxValue, width, height);
  const kmPath = linePath(points.map((point) => point.total_trip_km / 100), maxValue, width, height);

  return (
    <div className="chart-card">
      <div className="chart-legend">
        <span className="legend-dot running" /> Running N$/km
        <span className="legend-dot total" /> Total N$/km
        <span className="legend-dot km" /> Km / 100
      </div>
      <svg className="trend-chart" viewBox={`0 0 ${width} ${height}`} role="img" aria-label="Monthly cost and kilometer trend">
        <path className="trend-grid" d={`M 0 ${height * 0.25} H ${width} M 0 ${height * 0.5} H ${width} M 0 ${height * 0.75} H ${width}`} />
        <path className="trend-line running" d={runningPath} />
        <path className="trend-line total" d={totalPath} />
        <path className="trend-line km" d={kmPath} />
      </svg>
      <div className="trend-labels">
        {points.map((point) => (
          <span key={point.month}><strong>{point.month}</strong><small>{formatPerKm(point.running_cost_per_km)} / {formatKm(point.total_trip_km)}</small></span>
        ))}
      </div>
    </div>
  );
}

