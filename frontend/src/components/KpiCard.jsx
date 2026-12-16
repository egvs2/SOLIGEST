// frontend/src/components/KpiCard.jsx
export function KpiCard({ title, value, subtitle, icon: Icon }) {
  return (
    <div className="card" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: 10 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <span style={{ fontSize: 12.5, color: 'var(--text-secondary)', fontWeight: 500 }}>{title}</span>
        {Icon && <Icon size={17} color="var(--green-primary)" />}
      </div>
      <div style={{ fontSize: 28, fontWeight: 700, letterSpacing: '-0.02em', color: 'var(--text-primary)' }}>
        {value}
      </div>
      {subtitle && (
        <div style={{ fontSize: 12, color: 'var(--green-primary)', fontWeight: 500 }}>
          {subtitle}
        </div>
      )}
    </div>
  );
}