import React, { useEffect, useRef, useState } from 'react';

export default function MapViewer({ citizens, shuttles, waterLevel, selectedRouteIndex, interventionActive }) {
  const mapContainerRef = useRef(null);
  const mapRef = useRef(null);
  const [mapLoaded, setMapLoaded] = useState(false);

  // Constants
  const SILK_BOARD = { lat: 12.9176, lng: 77.6244 };
  const HSR_BYPASS = { lat: 12.9120, lng: 77.6380 };
  const BTM_SPAWN = { lat: 12.9160, lng: 77.6080 };
  const ST_JOHNS = { lat: 12.9290, lng: 77.6200 };

  // Trackers
  const floodZonesRef = useRef([]);
  const routesRef = useRef([]);
  const citizensRef = useRef([]);
  const shuttlesRef = useRef([]);
  const metroRef = useRef(null);

  // Tactical Dark Theme
  const tacticalDarkStyle = [
    { elementType: "geometry", stylers: [{ color: "#0a0f1d" }] },
    { elementType: "labels.text.stroke", stylers: [{ color: "#000000" }] },
    { elementType: "labels.text.fill", stylers: [{ color: "#4b5563" }] },
    { featureType: "administrative.locality", elementType: "labels.text.fill", stylers: [{ color: "#9ca3af" }] },
    { featureType: "road", elementType: "geometry", stylers: [{ color: "#1f2937" }] },
    { featureType: "road", elementType: "geometry.stroke", stylers: [{ color: "#111827" }] },
    { featureType: "road.highway", elementType: "geometry", stylers: [{ color: "#2d3748" }] },
    { featureType: "road.highway", elementType: "geometry.stroke", stylers: [{ color: "#1a202c" }] },
    { featureType: "water", elementType: "geometry", stylers: [{ color: "#030712" }] },
    { featureType: "water", elementType: "labels.text.fill", stylers: [{ color: "#1e3a8a" }] },
    { featureType: "poi", stylers: [{ visibility: "off" }] },
    { featureType: "transit", stylers: [{ visibility: "off" }] }
  ];

  useEffect(() => {
    const initMap = () => {
      if (mapRef.current || !window.google) return;

      const map = new window.google.maps.Map(mapContainerRef.current, {
        center: { lat: 12.9200, lng: 77.6150 },
        zoom: 14.5,
        styles: tacticalDarkStyle,
        disableDefaultUI: true,
        zoomControl: true,
        gestureHandling: "greedy",
        backgroundColor: "#0a0f1d"
      });
      mapRef.current = map;

      // 1. Hospital Markers
      const hospitals = [
        { name: "🏥 St. John's Hospital\n[Active Intake]", pos: ST_JOHNS },
        { name: "🏥 Apollo Jayanagar\n[Standby]", pos: { lat: 12.9150, lng: 77.5900 } },
        { name: "🏥 Narayana HSR\n[Active Clinic]", pos: { lat: 12.9090, lng: 77.6430 } }
      ];

      hospitals.forEach(h => {
        new window.google.maps.Marker({
          position: h.pos,
          map: map,
          label: { text: h.name, color: "white", fontSize: "10px", fontWeight: "bold" },
          icon: { path: window.google.maps.SymbolPath.CIRCLE, scale: 7, fillColor: "#EF4444", fillOpacity: 1, strokeWeight: 2, strokeColor: "#ffffff" }
        });
      });

      // 2. Tactical Road Routes (Fetched via Directions API)
      const routeConfigs = [
        { id: 0, name: 'ROUTE A: CORRIDOR ALPHA (MAIN UNDERPASS)', start: BTM_SPAWN, end: SILK_BOARD, defaultType: 'evacuation' },
        { id: 1, name: 'ROUTE B: ELEVATED DIVERSION', start: BTM_SPAWN, end: HSR_BYPASS, defaultType: 'evacuation' },
        { id: 2, name: 'ROUTE C: EMERGENCY BYPASS', start: BTM_SPAWN, end: { lat: 12.9226, lng: 77.6194 }, defaultType: 'evacuation' },
        { id: 3, name: 'MEDICAL DISPATCH', start: SILK_BOARD, end: ST_JOHNS, defaultType: 'medical' }
      ];

      const directionsService = new window.google.maps.DirectionsService();

      routeConfigs.forEach(config => {
        // Initialize blank layers immediately so state hooks don't crash
        const glow = new window.google.maps.Polyline({
          path: [],
          geodesic: true,
          strokeColor: '#6B7280',
          strokeOpacity: 0.1,
          strokeWeight: 10,
          map: map
        });

        const core = new window.google.maps.Polyline({
          path: [],
          geodesic: true,
          strokeColor: '#6B7280',
          strokeOpacity: 1.0,
          strokeWeight: 3,
          icons: [{
            icon: { path: window.google.maps.SymbolPath.FORWARD_CLOSED_ARROW, scale: 3, strokeOpacity: 1, fillOpacity: 1 },
            offset: '0%'
          }],
          map: map
        });

        const labelMarker = new window.google.maps.Marker({
          position: config.end,
          map: map,
          icon: { path: window.google.maps.SymbolPath.CIRCLE, scale: 0 },
          label: { text: config.name, color: '#9CA3AF', fontSize: '10px', fontWeight: 'bold' }
        });

        const routeObj = { ...config, glow, core, labelMarker, speed: 0 };
        routesRef.current.push(routeObj);

        // Fetch real road topology asynchronously
        directionsService.route({
          origin: config.start,
          destination: config.end,
          travelMode: window.google.maps.TravelMode.DRIVING
        }, (result, status) => {
          if (status === 'OK') {
            const path = result.routes[0].overview_path;
            const midPoint = path[Math.floor(path.length / 2)];
            glow.setPath(path);
            core.setPath(path);
            labelMarker.setPosition(midPoint);
          } else {
            // Fallback to straight line if API limits hit
            const path = [config.start, config.end];
            glow.setPath(path);
            core.setPath(path);
          }
        });
      });

      // 3. Flood Zones
      const zones = [
        { pos: SILK_BOARD, type: 'primary' },
        { pos: { lat: 12.9215, lng: 77.6180 }, type: 'secondary' },
        { pos: { lat: 12.9250, lng: 77.6480 }, type: 'secondary' }
      ];

      zones.forEach(zone => {
        const circle = new window.google.maps.Circle({
          strokeColor: zone.type === 'primary' ? '#EF4444' : '#F59E0B',
          strokeOpacity: 0.8,
          strokeWeight: 2,
          fillColor: zone.type === 'primary' ? '#EF4444' : '#F59E0B',
          fillOpacity: 0.25,
          map: map,
          center: zone.pos,
          radius: zone.type === 'primary' ? 60 : 40
        });
        floodZonesRef.current.push({ ...zone, circle });
      });

      setMapLoaded(true);
    };

    if (window.google && window.google.maps) {
      initMap();
    } else {
      const interval = setInterval(() => {
        if (window.google && window.google.maps) {
          initMap();
          clearInterval(interval);
        }
      }, 100);
      return () => clearInterval(interval);
    }
  }, []);

  // Arrow & Pulse Animation Loop traversing REAL roads
  useEffect(() => {
    if (!mapLoaded) return;
    let frame = 0;
    const interval = setInterval(() => {
      frame += 1;
      routesRef.current.forEach(r => {
        if (r.speed > 0 && r.core) {
          const icons = r.core.get('icons');
          if (icons && icons.length > 0) {
            icons[0].offset = `${(frame * r.speed) % 100}%`;
            r.core.set('icons', icons);
          }
        }
      });

      // Cinematic pulsing effect for flood zones
      floodZonesRef.current.forEach(zone => {
        if (zone.type === 'primary' && zone.baseRadius) {
          const pulseOp = zone.baseOpacity + Math.sin(frame * 0.15) * 0.15;
          const pulseRad = zone.baseRadius + Math.sin(frame * 0.15) * 12; // breathes outward
          zone.circle.setOptions({ fillOpacity: pulseOp, radius: pulseRad });
        }
      });

      // Pulse selected and blocked routes
      routesRef.current.forEach(r => {
        if (r.tacticalType === 'SELECTED') {
            const pulse = 0.4 + Math.sin(frame * 0.2) * 0.2;
            if(r.glow) r.glow.setOptions({ strokeOpacity: pulse });
        } else if (r.tacticalType === 'UNUSABLE') {
            const pulse = 0.2 + Math.sin(frame * 0.4) * 0.2; // faster pulse
            if(r.glow) r.glow.setOptions({ strokeOpacity: pulse });
        }
      });
    }, 50); // 20fps for smooth tactical pulse
    return () => clearInterval(interval);
  }, [mapLoaded]);

  // Sync Flood Zones
  useEffect(() => {
    if (!mapLoaded || floodZonesRef.current.length === 0 || !window.google) return;
    
    floodZonesRef.current.forEach(zone => {
      if (zone.type === 'primary') {
        zone.baseRadius = Math.max(40, waterLevel * 200);
        zone.baseOpacity = waterLevel > 1.2 ? 0.45 : 0.25;
        // Animation loop handles the actual setOptions to inject the sine wave
      }
    });
  }, [waterLevel, mapLoaded]);

  // Sync Tactical Routes (Quantum Optimizer Visuals)
  useEffect(() => {
    if (!mapLoaded || routesRef.current.length === 0) return;

    routesRef.current.forEach(route => {
      let tacticalType = 'DISABLED';

      // Determine state based on quantum solver output and environment
      if (route.defaultType === 'medical') {
        tacticalType = interventionActive ? 'MEDICAL' : 'DISABLED';
      } else {
        const isFlooded = route.id === 0 && waterLevel > 0.8;
        
        if (isFlooded) {
          tacticalType = 'UNUSABLE';
        } else if (selectedRouteIndex !== null && selectedRouteIndex !== undefined) {
          if (route.id === selectedRouteIndex) {
            tacticalType = 'SELECTED';
          } else {
            tacticalType = 'ALTERNATIVE';
          }
        } else {
          tacticalType = 'EVALUATING'; 
        }
      }

      // Apply Tactical Styling matrix
      let color, glowOpacity, arrowSpeed;
      switch(tacticalType) {
        case 'UNUSABLE': 
          color = '#EF4444'; glowOpacity = 0.4; arrowSpeed = 0; 
          break;
        case 'EVALUATING': 
          color = '#FACC15'; glowOpacity = 0.25; arrowSpeed = 1.0; 
          break;
        case 'MEDICAL': 
          color = '#00FFFF'; glowOpacity = 0.6; arrowSpeed = 2.0; 
          break;
        case 'SELECTED': 
          color = '#00FFFF'; glowOpacity = 0.8; arrowSpeed = 1.5; 
          break;
        case 'ALTERNATIVE':
          color = '#4B5563'; glowOpacity = 0.05; arrowSpeed = 0.2; 
          break;
        case 'DISABLED': 
        default:
          color = '#374151'; glowOpacity = 0.0; arrowSpeed = 0; 
          break;
      }

      route.tacticalType = tacticalType;
      route.glow.setOptions({ strokeColor: color, strokeOpacity: glowOpacity });
      
      if (tacticalType === 'UNUSABLE') {
        const lineSymbol = { path: 'M 0,-1 0,1', strokeOpacity: 1, scale: 4 };
        route.core.setOptions({ 
          strokeColor: color, 
          strokeOpacity: 0, 
          icons: [{ icon: lineSymbol, offset: '0', repeat: '20px' }] 
        });
      } else {
        route.core.setOptions({ 
          strokeColor: color, 
          strokeOpacity: tacticalType === 'ALTERNATIVE' || tacticalType === 'DISABLED' ? 0.3 : 1.0,
          icons: []
        });
      }
      
      route.labelMarker.setOptions({ label: { ...route.labelMarker.getLabel(), color: tacticalType === 'ALTERNATIVE' ? '#4B5563' : color } });
      route.speed = arrowSpeed;
    });
  }, [selectedRouteIndex, waterLevel, interventionActive, mapLoaded]);

  // Smooth Sync Citizens & Shuttles (60fps Interpolation)
  useEffect(() => {
    if (!mapLoaded || !window.google) return;

    // Helper for smooth marker interpolation
    const updateInterpolation = (refArray, newData, getIcon) => {
      newData.forEach((dataItem, idx) => {
        const newPos = { lat: dataItem.lat, lng: dataItem.lng };
        let obj = refArray.current[idx];

        if (!obj) {
          const m = new window.google.maps.Marker({
            position: newPos,
            map: mapRef.current,
            icon: getIcon(dataItem)
          });
          refArray.current[idx] = { marker: m, start: newPos, target: newPos, startTime: Date.now() };
        } else {
          obj.start = { lat: obj.marker.getPosition().lat(), lng: obj.marker.getPosition().lng() };
          obj.target = newPos;
          obj.startTime = Date.now();
          obj.marker.setIcon(getIcon(dataItem));
        }
      });
      // Cleanup obsolete markers
      while (refArray.current.length > newData.length) {
        const removed = refArray.current.pop();
        removed.marker.setMap(null);
      }
    };

    updateInterpolation(citizensRef, citizens, (c) => ({
      path: window.google.maps.SymbolPath.CIRCLE,
      scale: 3.5,
      fillColor: c.status === 'rescued' ? '#10B981' : c.status === 'stuck' ? '#EF4444' : '#FBBF24',
      fillOpacity: 1, strokeWeight: 1, strokeColor: '#000000'
    }));

    updateInterpolation(shuttlesRef, shuttles, () => ({
      path: window.google.maps.SymbolPath.CIRCLE,
      scale: 5, fillColor: '#00FFFF', fillOpacity: 1, strokeWeight: 2, strokeColor: '#FFFFFF'
    }));
  }, [citizens, shuttles, mapLoaded]);

  // Interpolation Physics Engine Loop
  useEffect(() => {
    if (!mapLoaded) return;
    let frameId;
    const animate = () => {
      const now = Date.now();
      const duration = 1000; // Exactly matches backend 1-tick delay
      
      const updatePositions = (refArray) => {
        refArray.current.forEach(obj => {
          if (!obj.start || !obj.target) return;
          const elapsed = now - obj.startTime;
          if (elapsed < duration) {
            const t = elapsed / duration; // Linear interpolation
            obj.marker.setPosition({
              lat: obj.start.lat + (obj.target.lat - obj.start.lat) * t,
              lng: obj.start.lng + (obj.target.lng - obj.start.lng) * t
            });
          } else {
            obj.marker.setPosition(obj.target);
          }
        });
      };
      
      updatePositions(citizensRef);
      updatePositions(shuttlesRef);
      frameId = requestAnimationFrame(animate);
    };
    frameId = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(frameId);
  }, [mapLoaded]);

  return (
    <div style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: '#0a0f1d' }}>
      <div ref={mapContainerRef} style={{ width: '100%', height: '100%', borderRadius: 'inherit' }} />
      
      {/* HUD: Candidate Routes Evaluation */}
      <div style={{
        position: 'absolute',
        top: '15px',
        left: '15px',
        backgroundColor: 'rgba(10, 15, 29, 0.85)',
        border: '1px solid rgba(255, 255, 255, 0.1)',
        borderRadius: '8px',
        padding: '12px',
        zIndex: 5,
        fontFamily: 'monospace',
        fontSize: '0.8rem',
        width: '240px',
        display: 'flex',
        flexDirection: 'column',
        gap: '8px',
        pointerEvents: 'none',
        boxShadow: '0 4px 15px rgba(0,0,0,0.5)'
      }}>
        <div style={{ fontWeight: 'bold', color: 'var(--primary)', borderBottom: '1px solid rgba(255, 255, 255, 0.1)', paddingBottom: '4px', letterSpacing: '1px' }}>
          🌐 CANDIDATE ROUTES
        </div>
        
        {/* Route A */}
        <div>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 'bold', fontSize: '0.85rem', color: 'var(--text-primary)' }}>
            <span>A: Corridor Alpha (Main Underpass)</span>
            <span style={{ color: waterLevel > 0.8 ? '#EF4444' : selectedRouteIndex === 0 ? '#00FFFF' : '#FACC15' }}>
              {waterLevel > 0.8 ? 'UNUSABLE' : selectedRouteIndex === 0 ? 'SELECTED' : 'EVALUATING'}
            </span>
          </div>
          <div style={{ fontSize: '0.7rem', color: 'var(--text-secondary)', lineHeight: '1.4', marginTop: '4px' }}>
            <span style={{color: '#9CA3AF'}}>PATH:</span> BTM Ground Zero → Silk Board Junction<br/>
            <span style={{color: '#9CA3AF'}}>INTENT:</span> Primary Civilian Extraction<br/>
            <span style={{color: '#9CA3AF'}}>STATE:</span> {waterLevel > 0.8 ? 'Excluded due to severe flooding' : 'Evaluating viable pathways'}<br/>
            <span style={{color: '#9CA3AF'}}>ETA:</span> {waterLevel > 0.8 ? 'N/A' : '14 mins'}
          </div>
        </div>

        {/* Route B */}
        <div style={{ borderTop: '1px solid rgba(255, 255, 255, 0.05)', paddingTop: '8px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 'bold', fontSize: '0.85rem', color: 'var(--text-primary)' }}>
            <span>B: Elevated Diversion</span>
            <span style={{ color: selectedRouteIndex === 1 ? '#00FFFF' : selectedRouteIndex !== null ? '#4B5563' : '#FACC15' }}>
              {selectedRouteIndex === 1 ? 'SELECTED' : selectedRouteIndex !== null ? 'ALTERNATIVE' : 'EVALUATING'}
            </span>
          </div>
          <div style={{ fontSize: '0.7rem', color: 'var(--text-secondary)', lineHeight: '1.4', marginTop: '4px' }}>
            <span style={{color: '#9CA3AF'}}>PATH:</span> BTM Ground Zero → HSR Safe-Zone<br/>
            <span style={{color: '#9CA3AF'}}>INTENT:</span> Flood Evacuation Route<br/>
            <span style={{color: '#9CA3AF'}}>STATE:</span> {selectedRouteIndex === 1 ? 'Selected due to lowest combined risk' : selectedRouteIndex !== null ? 'Alternative route with elevated congestion' : 'Evaluating viable pathways'}<br/>
            <span style={{color: '#9CA3AF'}}>ETA:</span> 18 mins
          </div>
        </div>

        {/* Route C */}
        <div style={{ borderTop: '1px solid rgba(255, 255, 255, 0.05)', paddingTop: '8px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 'bold', fontSize: '0.85rem', color: 'var(--text-primary)' }}>
            <span>C: Emergency Bypass</span>
            <span style={{ color: selectedRouteIndex === 2 ? '#00FFFF' : selectedRouteIndex !== null ? '#4B5563' : '#FACC15' }}>
              {selectedRouteIndex === 2 ? 'SELECTED' : selectedRouteIndex !== null ? 'ALTERNATIVE' : 'EVALUATING'}
            </span>
          </div>
          <div style={{ fontSize: '0.7rem', color: 'var(--text-secondary)', lineHeight: '1.4', marginTop: '4px' }}>
            <span style={{color: '#9CA3AF'}}>PATH:</span> BTM Ground Zero → Madiwala High Ground<br/>
            <span style={{color: '#9CA3AF'}}>INTENT:</span> Secondary Extraction Path<br/>
            <span style={{color: '#9CA3AF'}}>STATE:</span> {selectedRouteIndex === 2 ? 'Selected due to lowest combined risk' : selectedRouteIndex !== null ? 'Alternative route with elevated congestion' : 'Evaluating viable pathways'}<br/>
            <span style={{color: '#9CA3AF'}}>ETA:</span> 26 mins
          </div>
        </div>
      </div>

      {/* HUD: Tactical Legend */}
      <div style={{
        position: 'absolute',
        bottom: '30px',
        left: '15px',
        backgroundColor: 'rgba(10, 15, 29, 0.9)',
        border: '1px solid rgba(255, 255, 255, 0.1)',
        borderRadius: '8px',
        padding: '12px',
        zIndex: 5,
        fontFamily: 'monospace',
        fontSize: '0.75rem',
        pointerEvents: 'none',
        boxShadow: '0 4px 15px rgba(0,0,0,0.5)'
      }}>
        <div style={{ fontWeight: 'bold', color: 'var(--text-secondary)', marginBottom: '8px', letterSpacing: '1px' }}>TACTICAL ROUTES</div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '6px' }}>
          <div style={{ width: '16px', height: '16px', borderRadius: '50%', backgroundColor: 'rgba(239, 68, 68, 0.4)', border: '2px solid #EF4444' }}></div>
          <span style={{ color: '#EF4444', fontWeight: 'bold' }}>CRITICAL FLOOD ZONE</span>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '6px' }}>
          <div style={{ width: '10px', height: '10px', borderRadius: '50%', backgroundColor: '#FACC15', border: '1px solid #000' }}></div>
          <span style={{ color: '#FACC15', fontWeight: 'bold' }}>STRANDED CIVILIANS</span>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '6px' }}>
          <div style={{ width: '20px', height: '3px', backgroundColor: '#FACC15', boxShadow: '0 0 8px #FACC15' }}></div>
          <span style={{ color: '#FACC15', fontWeight: 'bold' }}>EMERGENCY EVACUATION CORRIDOR</span>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '6px' }}>
          <div style={{ width: '20px', height: '3px', backgroundColor: '#00FFFF', boxShadow: '0 0 8px #00FFFF' }}></div>
          <span style={{ color: '#00FFFF', fontWeight: 'bold' }}>EMERGENCY MEDICAL CORRIDOR</span>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '6px' }}>
          <div style={{ width: '20px', height: '3px', backgroundColor: '#00FFFF', boxShadow: '0 0 8px #00FFFF' }}></div>
          <span style={{ color: '#00FFFF', fontWeight: 'bold' }}>SELECTED ROUTE</span>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <div style={{ width: '20px', height: '3px', backgroundColor: '#EF4444', boxShadow: '0 0 8px #EF4444' }}></div>
          <span style={{ color: '#EF4444', fontWeight: 'bold' }}>UNUSABLE CORRIDOR</span>
        </div>
      </div>

      {/* Hospital Status Cards Floating HUD */}
      <div style={{
        position: 'absolute',
        top: '15px',
        right: '15px',
        backgroundColor: 'rgba(10, 15, 29, 0.85)',
        border: '1px solid rgba(255, 255, 255, 0.1)',
        borderRadius: '8px',
        padding: '12px',
        zIndex: 5,
        fontFamily: 'monospace',
        fontSize: '0.8rem',
        width: '210px',
        display: 'flex',
        flexDirection: 'column',
        gap: '8px',
        pointerEvents: 'none'
      }}>
        <div style={{ fontWeight: 'bold', color: 'var(--danger)', borderBottom: '1px solid rgba(255, 255, 255, 0.1)', paddingBottom: '4px', display: 'flex', justifyContent: 'space-between' }}>
          <span>🏥 EMERGENCY INTAKE</span>
          {interventionActive && <span style={{ animation: 'blink 1s infinite', color: '#EF4444' }}>🚨 ACTIVE</span>}
        </div>
        <div>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 'bold' }}>
            <span>St. John's Hospital</span>
            <span style={{ color: 'var(--danger)' }}>CRITICAL</span>
          </div>
          <div style={{ fontSize: '0.7rem', color: 'var(--text-secondary)' }}>
            BEDS: {Math.min(50, 32 + (interventionActive ? Math.floor(citizens.filter(c => c.status === 'rescued').length * 0.6) : 0))}/50
          </div>
          <div style={{ fontSize: '0.7rem', color: 'var(--text-secondary)' }}>
            CAPACITY: 150 Beds
            MEDICAL TEAMS: 4 Active
          </div>
        </div>
        <div style={{ borderTop: '1px solid rgba(255, 255, 255, 0.05)', paddingTop: '6px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 'bold' }}>
            <span>Apollo Jayanagar</span>
            <span style={{ color: 'var(--warning)' }}>STANDBY</span>
          </div>
          <div style={{ fontSize: '0.7rem', color: 'var(--text-secondary)' }}>
            BEDS: 15/30
          </div>
          <div style={{ fontSize: '0.7rem', color: 'var(--text-secondary)' }}>
            CAPACITY: 85 Beds
            MEDICAL TEAMS: 2 Active
          </div>
        </div>
        <div style={{ borderTop: '1px solid rgba(255, 255, 255, 0.05)', paddingTop: '6px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 'bold' }}>
            <span>Narayana HSR</span>
            <span style={{ color: 'var(--success)' }}>NOMINAL</span>
          </div>
          <div style={{ fontSize: '0.7rem', color: 'var(--text-secondary)' }}>
            BEDS: 8/12
          </div>
          <div style={{ fontSize: '0.7rem', color: 'var(--text-secondary)' }}>
            CAPACITY: 45 Beds
            MEDICAL TEAMS: 1 Active
          </div>
        </div>
      </div>
    </div>
  );
}
