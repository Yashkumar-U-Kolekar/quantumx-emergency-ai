import React, { useEffect, useRef } from 'react';

export default function QuantumChart({ quantumChartData, selectedRoute }) {
  const canvasRef = useRef(null);
  const { qubo, energy_history } = quantumChartData;

  useEffect(() => {
    if (!canvasRef.current || energy_history.length === 0) return;

    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    const dpr = window.devicePixelRatio || 1;
    
    // Set scale for high DPI screens
    const rect = canvas.getBoundingClientRect();
    canvas.width = rect.width * dpr;
    canvas.height = rect.height * dpr;
    ctx.scale(dpr, dpr);

    const width = rect.width;
    const height = rect.height;

    // Clear canvas
    ctx.clearRect(0, 0, width, height);

    // Padding
    const padding = { top: 15, right: 15, bottom: 25, left: 35 };
    const chartWidth = width - padding.left - padding.right;
    const chartHeight = height - padding.top - padding.bottom;

    // Math scales
    const minEnergy = Math.min(...energy_history);
    const maxEnergy = Math.max(...energy_history);
    const energyRange = maxEnergy - minEnergy || 1.0;

    // Draw Axes
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.1)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(padding.left, padding.top);
    ctx.lineTo(padding.left, height - padding.bottom);
    ctx.lineTo(width - padding.right, height - padding.bottom);
    ctx.stroke();

    // Draw grid lines
    ctx.fillStyle = 'rgba(255, 255, 255, 0.4)';
    ctx.font = '9px monospace';
    ctx.textAlign = 'right';
    
    const yTicks = 4;
    for (let i = 0; i <= yTicks; i++) {
      const val = minEnergy + (energyRange * (i / yTicks));
      const y = height - padding.bottom - (chartHeight * (i / yTicks));
      
      // Draw grid line
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.05)';
      ctx.beginPath();
      ctx.moveTo(padding.left, y);
      ctx.lineTo(width - padding.right, y);
      ctx.stroke();
      
      // Text label
      ctx.fillText(val.toFixed(1), padding.left - 6, y + 3);
    }

    // Label bottom X axes
    ctx.textAlign = 'center';
    ctx.fillText('0', padding.left, height - padding.bottom + 12);
    ctx.fillText(`${energy_history.length}`, width - padding.right, height - padding.bottom + 12);

    // Draw Line
    ctx.strokeStyle = 'var(--primary)';
    ctx.lineWidth = 2;
    ctx.shadowBlur = 4;
    ctx.shadowColor = 'var(--primary-glow)';
    ctx.beginPath();

    energy_history.forEach((val, index) => {
      const x = padding.left + (chartWidth * (index / (energy_history.length - 1)));
      const y = height - padding.bottom - (chartHeight * ((val - minEnergy) / energyRange));
      if (index === 0) {
        ctx.moveTo(x, y);
      } else {
        ctx.lineTo(x, y);
      }
    });
    ctx.stroke();
    
    // Reset shadow
    ctx.shadowBlur = 0;
  }, [energy_history]);

  return (
    <div style={{ display: 'flex', gap: '20px', height: '100%', alignItems: 'stretch' }}>
      {/* QUBO Matrix View */}
      <div style={{ flex: 1.2, display: 'flex', flexDirection: 'column', gap: '8px' }}>
        <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', fontFamily: 'monospace', fontWeight: 'bold' }}>
          🧮 QUBO COST MATRIX (3X3)
        </div>
        {qubo.length === 0 ? (
          <div className="glass" style={{
            flex: 1,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: '0.8rem',
            color: 'var(--text-muted)',
            fontFamily: 'monospace'
          }}>
            [MATRIX UNFORMULATED]
          </div>
        ) : (
          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(3, 1fr)',
            gap: '6px',
            backgroundColor: 'var(--bg-primary)',
            padding: '8px',
            borderRadius: '6px',
            border: '1px solid rgba(255, 255, 255, 0.05)',
            fontFamily: 'var(--font-family-mono)',
            fontSize: '0.8rem',
            textAlign: 'center',
            alignItems: 'center'
          }}>
            {qubo.map((row, rIdx) => 
              row.map((val, cIdx) => (
                <div 
                  key={`${rIdx}-${cIdx}`}
                  style={{
                    padding: '6px 2px',
                    backgroundColor: 'rgba(255, 255, 255, 0.02)',
                    border: '1px solid rgba(255, 255, 255, 0.05)',
                    borderRadius: '4px',
                    color: rIdx === cIdx ? 'var(--primary)' : 'var(--text-secondary)'
                  }}
                >
                  {val.toFixed(1)}
                </div>
              ))
            )}
          </div>
        )}
      </div>

      {/* Annealing Chart View */}
      <div style={{ flex: 2.3, display: 'flex', flexDirection: 'column', gap: '8px' }}>
        <div style={{ 
          fontSize: '0.75rem', 
          color: 'var(--text-secondary)', 
          fontFamily: 'monospace', 
          fontWeight: 'bold',
          display: 'flex',
          justifyContent: 'space-between'
        }}>
          <span>📉 SIMULATED ANNEALING CONVERGENCE</span>
          {selectedRoute && <span style={{ color: 'var(--success)' }}>collapsed to {selectedRoute.split(':')[0]}</span>}
        </div>
        {energy_history.length === 0 ? (
          <div className="glass" style={{
            flex: 1,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: '0.8rem',
            color: 'var(--text-muted)',
            fontFamily: 'monospace'
          }}>
            Waiting for solver start trigger (T+15s)...
          </div>
        ) : (
          <div style={{ flex: 1, position: 'relative' }}>
            <canvas ref={canvasRef} style={{ width: '100%', height: '100%', display: 'block' }} />
          </div>
        )}
      </div>
    </div>
  );
}
