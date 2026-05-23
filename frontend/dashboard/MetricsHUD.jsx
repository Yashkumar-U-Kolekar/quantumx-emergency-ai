import React from 'react';

export default function MetricsHUD({ 
  isConnected, 
  tick, 
  waterLevel, 
  metrics, 
  startSimulation, 
  stopSimulation, 
  resetSimulation 
}) {
  const getSeverityColor = (level) => {
    if (level === 'CRITICAL') return 'var(--danger)';
    if (level === 'WARNING') return 'var(--warning)';
    return 'var(--success)';
  };

  return (
    <div style={{
      width: '100%',
      height: '100%',
      display: 'flex',
      justifycontent: 'space-between',
      alignItems: 'center',
      gap: '20px'
    }}>
      {/* Platform Title */}
      <div style={{ display: 'flex', flexDirection: 'column' }}>
        <h1 style={{
          fontSize: '1.4rem',
          fontFamily: 'var(--font-family-display)',
          background: 'linear-gradient(to right, #00f2fe, #4facfe)',
          WebkitBackgroundClip: 'text',
          WebkitTextFillColor: 'transparent',
          fontWeight: 800
        }}>
          QUANTUMX // EMERGENCY AI
        </h1>
        <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.75rem', color: 'var(--text-muted)' }}>
          <span style={{
            width: '8px',
            height: '8px',
            borderRadius: '50%',
            backgroundColor: isConnected ? 'var(--success)' : 'var(--danger)',
            display: 'inline-block',
            boxShadow: isConnected ? '0 0 8px var(--success)' : 'none',
            animation: isConnected ? 'blink 2s infinite' : 'none'
          }} />
          {isConnected ? 'LIVE ENGINE WEB-PORT' : 'DISCONNECTED FROM HOST'}
        </div>
      </div>

      {/* Metrics Row */}
      <div style={{ display: 'flex', gap: '16px', flex: 1, justifyContent: 'center' }}>
        {/* Tick Timer */}
        <div className="glass" style={{ padding: '8px 16px', minWidth: '100px', display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
          <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', fontFamily: 'monospace' }}>TIMELINE</span>
          <span style={{ fontSize: '1.2rem', fontWeight: 'bold', fontFamily: 'var(--font-family-mono)' }}>T+{tick}s</span>
        </div>

        {/* Flood Water Level */}
        <div className="glass" style={{ padding: '8px 16px', minWidth: '130px', display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
          <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', fontFamily: 'monospace' }}>FLOOD DEPTH</span>
          <span style={{ 
            fontSize: '1.2rem', 
            fontWeight: 'bold', 
            fontFamily: 'var(--font-family-mono)',
            color: waterLevel > 1.2 ? 'var(--danger)' : waterLevel > 0.6 ? 'var(--warning)' : 'var(--text-primary)'
          }}>
            {waterLevel.toFixed(2)}m
          </span>
        </div>

        {/* Evacuation Meter */}
        <div className="glass" style={{ padding: '8px 16px', minWidth: '160px', display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
          <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', fontFamily: 'monospace' }}>CIVILIAN EVACUATION</span>
          <span style={{ fontSize: '1.2rem', fontWeight: 'bold', fontFamily: 'var(--font-family-mono)', color: 'var(--success)' }}>
            {metrics.rescued_citizens} / 30
          </span>
        </div>

        {/* Danger Level */}
        <div className="glass" style={{ padding: '8px 16px', minWidth: '140px', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
          <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', fontFamily: 'monospace', marginBottom: '2px' }}>CRISIS LEVEL</span>
          <span 
            className={metrics.flood_severity === 'CRITICAL' ? 'status-badge critical' : metrics.flood_severity === 'WARNING' ? 'status-badge warning' : 'status-badge stable'}
            style={{ 
              fontSize: '0.85rem', 
              fontWeight: 'bold', 
              fontFamily: 'var(--font-family-mono)',
              padding: '2px 8px'
            }}
          >
            {metrics.flood_severity}
          </span>
        </div>

        {/* Crowd Density */}
        <div className="glass" style={{ padding: '8px 16px', minWidth: '130px', display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
          <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', fontFamily: 'monospace' }}>STRANDED CIVILIANS</span>
          <span style={{ fontSize: '1.2rem', fontWeight: 'bold', fontFamily: 'var(--font-family-mono)' }}>
            {(metrics.density * 100).toFixed(0)}%
          </span>
        </div>
      </div>

      {/* Control Buttons */}
      <div style={{ display: 'flex', gap: '8px' }}>
        <button 
          onClick={startSimulation}
          disabled={!isConnected}
          style={{
            backgroundColor: 'var(--primary)',
            color: 'var(--bg-primary)',
            border: 'none',
            borderRadius: '6px',
            padding: '10px 18px',
            fontFamily: 'var(--font-family-sans)',
            fontWeight: 'bold',
            fontSize: '0.85rem',
            cursor: 'pointer',
            opacity: isConnected ? 1 : 0.5,
            transition: 'all 0.2s',
            boxShadow: '0 0 10px rgba(6, 182, 212, 0.4)'
          }}
        >
          ▶ RUN DEMO
        </button>
        <button 
          onClick={stopSimulation}
          disabled={!isConnected}
          style={{
            backgroundColor: 'transparent',
            color: 'var(--text-primary)',
            border: '1px solid var(--border-color)',
            borderRadius: '6px',
            padding: '10px 14px',
            fontFamily: 'var(--font-family-sans)',
            fontWeight: '500',
            fontSize: '0.85rem',
            cursor: 'pointer',
            transition: 'all 0.2s'
          }}
        >
          ⏸ PAUSE
        </button>
        <button 
          onClick={resetSimulation}
          disabled={!isConnected}
          style={{
            backgroundColor: 'transparent',
            color: 'var(--text-secondary)',
            border: '1px solid var(--border-color)',
            borderRadius: '6px',
            padding: '10px 14px',
            fontFamily: 'var(--font-family-sans)',
            fontWeight: '500',
            fontSize: '0.85rem',
            cursor: 'pointer',
            transition: 'all 0.2s'
          }}
        >
          🔄 RESET
        </button>
      </div>
    </div>
  );
}
