interface StatCardProps {
  label: string;
  value: string;
  detail?: string;
  tone?: 'blue' | 'purple' | 'neutral';
}

export function StatCard({ label, value, detail, tone = 'neutral' }: StatCardProps) {
  return (
    <section className={`stat-card ${tone}`}>
      <span>{label}</span>
      <strong>{value}</strong>
      {detail ? <small>{detail}</small> : null}
    </section>
  );
}
