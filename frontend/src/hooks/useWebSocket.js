import { useState, useEffect, useRef, useCallback } from 'react';

export function useWebSocket(url = 'ws://localhost:8000/ws') {
  const [isConnected, setIsConnected] = useState(false);
  const [tick, setTick] = useState(0);
  const [waterLevel, setWaterLevel] = useState(0.0);
  const [selectedRoute, setSelectedRoute] = useState(null);
  const [selectedRouteIndex, setSelectedRouteIndex] = useState(null);
  const [selectedRouteStatus, setSelectedRouteStatus] = useState("EVALUATING");
  const [selectedRouteReason, setSelectedRouteReason] = useState("");
  const [interventionActive, setInterventionActive] = useState(false);
  
  const [metrics, setMetrics] = useState({
    active_evacuees: 30,
    rescued_citizens: 0,
    flood_severity: 'NORMAL',
    density: 0.3
  });

  const [citizens, setCitizens] = useState([]);
  const [shuttles, setShuttles] = useState([]);
  
  const [agents, setAgents] = useState({
    'Detection Agent': { status: 'idle', role: 'Crisis & Disruption Perception', response: '' },
    'Optimization Agent': { status: 'idle', role: 'Quantum-Inspired Route Solver', response: '' },
    'Hospital Agent': { status: 'idle', role: 'Emergency Medical Services Dispatch', response: '' },
    'Communication Agent': { status: 'idle', role: 'Public Relations & Warning Systems', response: '' }
  });

  const [actionLogs, setActionLogs] = useState([]);
  const [quantumChartData, setQuantumChartData] = useState({
    qubo: [],
    energy_history: []
  });

  const socketRef = useRef(null);

  // Connection Handler
  useEffect(() => {
    const socket = new WebSocket(url);
    socketRef.current = socket;

    socket.onopen = () => {
      setIsConnected(true);
      addActionLog('System', 'Connected to FastAPI simulation server.', 'success');
    };

    socket.onmessage = (event) => {
      const message = JSON.parse(event.data);
      
      switch (message.type) {
        case 'SIM_STATE':
          setTick(message.tick);
          setWaterLevel(message.water_level);
          setMetrics(message.metrics);
          setCitizens(message.citizens);
          setShuttles(message.shuttles);
          setInterventionActive(message.intervention_active);
          if (message.selectedRoute) {
            setSelectedRoute(message.selectedRoute);
            // Map string name to tactical route index dynamically
            if (message.selectedRoute.includes("Route A")) setSelectedRouteIndex(0);
            else if (message.selectedRoute.includes("Route B")) setSelectedRouteIndex(1);
            else if (message.selectedRoute.includes("Route C")) setSelectedRouteIndex(2);
          }
          if (message.selectedRouteStatus) setSelectedRouteStatus(message.selectedRouteStatus);
          if (message.selectedRouteReason) setSelectedRouteReason(message.selectedRouteReason);
          // Merge incoming agent statuses while preserving responses unless reset
          setAgents(prev => {
            const next = { ...prev };
            Object.keys(message.agents).forEach(name => {
              if (next[name]) {
                next[name].status = message.agents[name].status;
                // Only overwrite role if provided
                if (message.agents[name].role) {
                  next[name].role = message.agents[name].role;
                }
              }
            });
            return next;
          });
          break;

        case 'AGENT_UPDATE':
          setAgents(prev => {
            const next = { ...prev };
            if (next[message.agent]) {
              next[message.agent].status = message.status;
              if (message.response) {
                next[message.agent].response = message.response;
              }
            }
            return next;
          });
          addActionLog(message.agent, `Executing: ${message.role} (${message.status})`, 'info');
          break;

        case 'QUANTUM_SOLVE':
          setQuantumChartData({
            qubo: message.qubo,
            energy_history: message.energy_history
          });
          setSelectedRoute(message.selected_route);
          setSelectedRouteIndex(message.selected_route_index);
          break;

        case 'SYS_ALERT':
          addActionLog(message.title, message.description, message.severity.toLowerCase());
          break;

        default:
          break;
      }
    };

    socket.onclose = () => {
      setIsConnected(false);
      addActionLog('System', 'Disconnected from server.', 'danger');
    };

    socket.onerror = (error) => {
      console.error('WebSocket error:', error);
    };

    return () => {
      socket.close();
    };
  }, [url]);

  // Actions
  const startSimulation = useCallback(() => {
    if (socketRef.current && socketRef.current.readyState === WebSocket.OPEN) {
      // Clear previous run logs/states
      setActionLogs([]);
      setSelectedRoute(null);
      setSelectedRouteIndex(null);
      setSelectedRouteStatus("EVALUATING");
      setSelectedRouteReason("");
      setQuantumChartData({ qubo: [], energy_history: [] });
      setAgents({
        'Detection Agent': { status: 'idle', role: 'Crisis & Disruption Perception', response: '' },
        'Optimization Agent': { status: 'idle', role: 'Quantum-Inspired Route Solver', response: '' },
        'Hospital Agent': { status: 'idle', role: 'Emergency Medical Services Dispatch', response: '' },
        'Communication Agent': { status: 'idle', role: 'Public Relations & Warning Systems', response: '' }
      });
      
      socketRef.current.send(JSON.stringify({ action: 'start' }));
    }
  }, []);

  const stopSimulation = useCallback(() => {
    if (socketRef.current && socketRef.current.readyState === WebSocket.OPEN) {
      socketRef.current.send(JSON.stringify({ action: 'stop' }));
    }
  }, []);

  const resetSimulation = useCallback(() => {
    if (socketRef.current && socketRef.current.readyState === WebSocket.OPEN) {
      socketRef.current.send(JSON.stringify({ action: 'reset' }));
      setTick(0);
      setWaterLevel(0.0);
      setSelectedRoute(null);
      setSelectedRouteIndex(null);
      setSelectedRouteStatus("EVALUATING");
      setSelectedRouteReason("");
      setInterventionActive(false);
      setMetrics({
        active_evacuees: 30,
        rescued_citizens: 0,
        flood_severity: 'NORMAL',
        density: 0.3
      });
      setCitizens([]);
      setShuttles([]);
      setAgents({
        'Detection Agent': { status: 'idle', role: 'Crisis & Disruption Perception', response: '' },
        'Optimization Agent': { status: 'idle', role: 'Quantum-Inspired Route Solver', response: '' },
        'Hospital Agent': { status: 'idle', role: 'Emergency Medical Services Dispatch', response: '' },
        'Communication Agent': { status: 'idle', role: 'Public Relations & Warning Systems', response: '' }
      });
      setQuantumChartData({ qubo: [], energy_history: [] });
      setActionLogs([]);
    }
  }, []);

  // Helper to append log messages
  const addActionLog = (source, message, type = 'info') => {
    const timestamp = new Date().toLocaleTimeString();
    setActionLogs(prev => [
      { id: Math.random().toString(), timestamp, source, message, type },
      ...prev
    ]);
  };

  return {
    isConnected,
    tick,
    waterLevel,
    selectedRoute,
    selectedRouteIndex,
    selectedRouteStatus,
    selectedRouteReason,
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
  };
}
