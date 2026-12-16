import React from 'react';

export default function ChartBars({ title, data = [], color = 'var(--black)' }) {
  const max = Math.max(...data.map((d) => d.value), 1);

  return (
    <div className="settings-card">
      <h3>{title}</h3>
      {data.length === 0 ? (
        <p style={{ fontSize: 13, color: 'var(--muted)' }}>No chart data yet.</p>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {data.map((d) => (
            <div key={d.label}>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12.5, marginBottom: 4 }}>
                <span style={{ fontWeight: 600 }}>{d.label}</span>
                <span style={{ color: 'var(--muted)', fontWeight: 700 }}>{d.value}</span>
              </div>
              <div style={{ height: 10, borderRadius: 999, background: '#F4F0E8', overflow: 'hidden' }}>
                <div
                  style={{
                    height: '100%',
                    width: `${Math.max(6, (d.value / max) * 100)}%`,
                    background: color,
                    borderRadius: 999,
                    transition: 'width .4s ease',
                  }}
                />
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
