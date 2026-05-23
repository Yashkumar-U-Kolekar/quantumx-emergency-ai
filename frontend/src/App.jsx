import React from 'react';
import { useWebSocket } from './hooks/useWebSocket';
import MetricsHUD from './components/MetricsHUD';
import MapViewer from './components/MapViewer';
import AgentPanel from './components/AgentPanel';
import ConsoleLog from './components/ConsoleLog';
import QuantumChart from './components/QuantumChart';

export default function App() {
  const wsUrl = 'ws://localhost:8000/ws';
  
  const {
    isConnected,
    tick,
    waterLevel,
    selectedRoute,
    selectedRouteIndex,
    interventionActive,
    metrics,
    citizens,
    shuttles,
    agents,
    actionLogs,
    quantumChartData,
    startSimulation,
    stopSimulation,
    resetSimulation
  } = useWebSocket(wsUrl);

  return (
    <div className="app-container">
      {/* 1. Header with HUD and Controls */}
      <header className="header">
        <MetricsHUD 
          isConnected={isConnected}
          tick={tick}
          waterLevel={waterLevel}
          metrics={metrics}
          startSimulation={startSimulation}
          stopSimulation={stopSimulation}
          resetSimulation={resetSimulation}
        />
      </header>

      {/* 2. Map Container (Left Panel) */}
      <main className="map-container">
        <MapViewer 
          citizens={citizens}
          shuttles={shuttles}
          waterLevel={waterLevel}
          selectedRouteIndex={selectedRouteIndex}
          interventionActive={interventionActive}
        />
      </main>

      {/* 3. Multi-Agent Flow Panel (Right Panel) */}
      <aside className="right-panel">
        <AgentPanel agents={agents} />
      </aside>

      {/* 4. Console Log & Quantum Solver telemetry (Bottom Panel) */}
      <footer className="bottom-panel" style={{ display: 'grid', gridTemplateColumns: '1fr 1.2fr', gap: '30px', alignItems: 'stretch' }}>
        {/* Left Side: Console logs */}
        <div style={{ minHeight: 0 }}>
          <ConsoleLog actionLogs={actionLogs} />
        </div>
        
        {/* Right Side: Solver visualization */}
        <div style={{ minHeight: 0 }}>
          <QuantumChart 
            quantumChartData={quantumChartData} 
            selectedRoute={selectedRoute} 
          />
        </div>
      </footer>
    </div>
  );
}
