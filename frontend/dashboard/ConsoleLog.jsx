import React from 'react';

export default function ConsoleLog({ actionLogs }) {
  const getLogStyle = (type) => {
    switch (type) {
      case 'success':
        return { color: 'var(--success)' };
      case 'warning':
        return { color: 'var(--warning)' };
      case 'danger':
      case 'critical':
        return { color: 'var(--danger)' };
      case 'info':
        return { color: 'var(--primary)' };
      default:
        return { color: 'var(--text-primary)' };
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%', gap: '8px' }}>
      <div style={{
        fontFamily: 'var(--font-family-display)',
        fontSize: '0.9rem',
        fontWeight: 'bold',
        color: 'var(--text-secondary)',
        borderBottom: '1px solid var(--border-color)',
        paddingBottom: '4px',
        display: 'flex',
        justifyContent: 'space-between'
      }}>
        <span>📋 DISPATCH CONTROL LOGS</span>
        <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>STREAMING LIVE</span>
      </div>

      <div style={{
        flex: 1,
        overflowY: 'auto',
        backgroundColor: 'var(--bg-primary)',
        borderRadius: '6px',
        padding: '10px',
        fontFamily: 'var(--font-family-mono)',
        fontSize: '0.8rem',
        border: '1px solid rgba(255, 255, 255, 0.05)',
        display: 'flex',
        flexDirection: 'column',
        gap: '6px'
      }}>
        {actionLogs.length === 0 ? (
          <div style={{ color: 'var(--text-muted)', textAlign: 'center', marginTop: '12px' }}>
            No logs recorded. Press "Run Demo" to start.
          </div>
        ) : (
          actionLogs.map((log) => (
            <div key={log.id} className="log-entry" style={{ display: 'flex', gap: '10px', lineBreak: 'anywhere' }}>
              <span style={{ color: 'var(--text-muted)' }}>[{log.timestamp}]</span>
              <span style={{ fontWeight: 'bold', ...getLogStyle(log.type) }}>
                {log.source.toUpperCase()} //
              </span>
              <span style={{ color: 'var(--text-primary)' }}>{log.message}</span>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
