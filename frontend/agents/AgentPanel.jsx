import React from 'react';

export default function AgentPanel({ agents }) {
  const getStatusStyle = (status) => {
    switch (status) {
      case 'thinking':
        return { color: 'var(--primary)', text: 'THINKING', class: 'info' };
      case 'completed':
        return { color: 'var(--success)', text: 'COMPLETED', class: 'success' };
      case 'failed':
        return { color: 'var(--danger)', text: 'FAILED', class: 'critical' };
      default:
        return { color: 'var(--text-muted)', text: 'IDLE', class: 'muted' };
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px', height: '100%' }}>
      <h3 style={{
        fontFamily: 'var(--font-family-display)',
        fontSize: '1.25rem',
        borderBottom: '1px solid var(--border-color)',
        paddingBottom: '8px',
        color: 'var(--primary)',
        display: 'flex',
        alignItems: 'center',
        gap: '8px'
      }}>
        🤖 MULTI-AGENT CORRIDOR
      </h3>

      <div style={{
        display: 'flex',
        flexDirection: 'column',
        gap: '12px',
        overflowY: 'auto',
        flex: 1,
        paddingRight: '4px'
      }}>
        {Object.entries(agents).map(([name, data]) => {
          const statusDetails = getStatusStyle(data.status);
          
          return (
            <div 
              key={name}
              className={`glass ${data.status === 'thinking' ? 'neon-glow' : ''}`}
              style={{
                padding: '16px',
                transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
                display: 'flex',
                flexDirection: 'column',
                gap: '8px',
                borderLeft: data.status === 'completed' ? '4px solid var(--success)' : 
                           data.status === 'thinking' ? '4px solid var(--primary)' : '1px solid var(--border-color)'
              }}
            >
              <div style={{ display: 'flex', justifycontent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontWeight: 'bold', fontSize: '0.95rem' }}>{name}</span>
                <span className={`status-badge ${statusDetails.class}`} style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                  {data.status === 'thinking' && (
                    <span style={{
                      width: '6px',
                      height: '6px',
                      borderRadius: '50%',
                      backgroundColor: 'var(--primary)',
                      display: 'inline-block',
                      animation: 'blink 1.2s infinite'
                    }} />
                  )}
                  {statusDetails.text}
                </span>
              </div>
              
              <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', fontFamily: 'monospace' }}>
                ROLE: {data.role}
              </div>

              {/* Agent speech/terminal window */}
              {data.response && (
                <div style={{
                  backgroundColor: 'var(--bg-primary)',
                  borderRadius: '6px',
                  padding: '10px',
                  fontSize: '0.8rem',
                  fontFamily: 'var(--font-family-mono)',
                  color: 'var(--text-primary)',
                  border: '1px solid rgba(255, 255, 255, 0.05)',
                  lineHeight: '1.4',
                  whiteSpace: 'pre-wrap',
                  maxHeight: '120px',
                  overflowY: 'auto'
                }}>
                  {data.response}
                </div>
              )}

              {data.status === 'thinking' && !data.response && (
                <div style={{
                  backgroundColor: 'var(--bg-primary)',
                  borderRadius: '6px',
                  padding: '10px',
                  fontSize: '0.8rem',
                  fontFamily: 'var(--font-family-mono)',
                  color: 'var(--primary)',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px'
                }}>
                  <span style={{ animation: 'blink 1.5s infinite', fontWeight: 'bold' }}>&gt;</span>
                  <span className="typing-effect" style={{ letterSpacing: '1px' }}>PROCESSING NEURAL MATRIX...</span>
                  <span className="cursor-blink" style={{ width: '6px', height: '12px', backgroundColor: 'var(--primary)', display: 'inline-block' }}></span>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
