import React, { useEffect, useRef } from 'react';

export default function MapViewer({ citizens, shuttles, waterLevel, selectedRouteIndex, interventionActive }) {
  const containerRef = useRef(null);
  const viewerRef = useRef(null);
  
  // Cache of active entities to prevent redraw flicker
  const citizenEntities = useRef({});
  const shuttleEntities = useRef({});
  const floodEntity = useRef(null);
  const routeEntities = useRef([]);

  // Coordinate references
  const SILK_BOARD = { lat: 12.9176, lng: 77.6244 };
  const HSR_DEPOT = { lat: 12.9100, lng: 77.6350 };
  const HSR_BYPASS = { lat: 12.9120, lng: 77.6380 };
  const BTM_SPAWN = { lat: 12.9160, lng: 77.6080 };

  useEffect(() => {
    if (!containerRef.current || !window.Cesium) return;

    // Initialize Cesium Viewer
    const viewer = new window.Cesium.Viewer(containerRef.current, {
      animation: false,
      timeline: false,
      baseLayerPicker: false,
      geocoder: false,
      homeButton: false,
      infoBox: false,
      sceneModePicker: false,
      navigationHelpButton: false,
      selectionIndicator: false,
      fullscreenButton: false,
      navigationInstructionsInitiallyVisible: false
    });

    viewerRef.current = viewer;

    // Remove credits/logo display for clean UI overlay
    const credit = viewer.bottomContainer;
    if (credit) {
      credit.style.display = 'none';
    }

    // Disable orbiting/tilting/free-look to enforce a stable command-center overview (pan and zoom only)
    viewer.scene.screenSpaceCameraController.enableRotate = false;
    viewer.scene.screenSpaceCameraController.enableTilt = false;
    viewer.scene.screenSpaceCameraController.enableLook = false;
    
    // Disable automatic tracking of entities on double click
    viewer.screenSpaceEventHandler.removeInputAction(Cesium.ScreenSpaceEventType.LEFT_DOUBLE_CLICK);

    // Set camera view over Silk Board Junction
    viewer.camera.setView({
      destination: window.Cesium.Cartesian3.fromDegrees(
        SILK_BOARD.lng,
        SILK_BOARD.lat - 0.015, // tilt offset
        2500.0 // 2.5km altitude
      ),
      orientation: {
        heading: window.Cesium.Math.toRadians(0.0),
        pitch: window.Cesium.Math.toRadians(-45.0),
        roll: 0.0
      }
    });

    // Draw static route lines
    const Cesium = window.Cesium;
    
    // Route A: Silk Board (Red / Danger)
    const routeAPaths = viewer.entities.add({
      polyline: {
        positions: Cesium.Cartesian3.fromDegreesArray([
          BTM_SPAWN.lng, BTM_SPAWN.lat,
          SILK_BOARD.lng, SILK_BOARD.lat
        ]),
        width: 4,
        material: Cesium.Color.RED.withAlpha(0.6)
      }
    });

    // Route B: HSR Bypass Corridor (Green / Primary Corridor)
    const routeBPaths = viewer.entities.add({
      polyline: {
        positions: Cesium.Cartesian3.fromDegreesArray([
          BTM_SPAWN.lng, BTM_SPAWN.lat,
          HSR_BYPASS.lng, HSR_BYPASS.lat
        ]),
        width: 4,
        material: Cesium.Color.GRAY.withAlpha(0.6)
      }
    });

    // Route C: Madiwala Road (Orange / Secondary Congested)
    const routeCPaths = viewer.entities.add({
      polyline: {
        positions: Cesium.Cartesian3.fromDegreesArray([
          BTM_SPAWN.lng, BTM_SPAWN.lat,
          SILK_BOARD.lng - 0.005, SILK_BOARD.lat + 0.005
        ]),
        width: 4,
        material: Cesium.Color.ORANGE.withAlpha(0.6)
      }
    });

    routeEntities.current = [routeAPaths, routeBPaths, routeCPaths];

    // Create the Flood Ellipse
    floodEntity.current = viewer.entities.add({
      position: Cesium.Cartesian3.fromDegrees(SILK_BOARD.lng, SILK_BOARD.lat),
      ellipse: {
        semiMajorAxis: 10.0, // Initial tiny flood
        semiMinorAxis: 10.0,
        material: Cesium.Color.RED.withAlpha(0.25),
        outline: true,
        outlineColor: Cesium.Color.RED,
        height: 0
      }
    });

    // Clean up on unmount
    return () => {
      viewer.destroy();
    };
  }, []);

  // Update Route highlight when Optimization Agent reports a decision
  useEffect(() => {
    if (!viewerRef.current || routeEntities.current.length === 0) return;
    const Cesium = window.Cesium;

    routeEntities.current.forEach((entity, index) => {
      if (index === selectedRouteIndex) {
        // Highlight chosen route green and thick
        entity.polyline.width = 8;
        entity.polyline.material = Cesium.Color.SPRINGGREEN;
      } else if (index === 0 && waterLevel > 0.8) {
        // Redden and block Route A if flooded
        entity.polyline.width = 4;
        entity.polyline.material = Cesium.Color.RED;
      } else {
        // Keep others greyed out or warning orange
        entity.polyline.width = 4;
        entity.polyline.material = index === 2 ? Cesium.Color.ORANGE.withAlpha(0.4) : Cesium.Color.GRAY.withAlpha(0.4);
      }
    });
  }, [selectedRouteIndex, waterLevel]);

  // Update Flood Zone Dimensions based on Water Level
  useEffect(() => {
    if (!viewerRef.current || !floodEntity.current) return;
    
    // Scale flood radius procedures (1 meter level = 500m radius)
    const radius = Math.max(10.0, waterLevel * 500.0);
    floodEntity.current.ellipse.semiMajorAxis = radius;
    floodEntity.current.ellipse.semiMinorAxis = radius;
    
    // Pulse transparency based on critical state
    if (waterLevel > 1.2) {
      floodEntity.current.ellipse.material = window.Cesium.Color.RED.withAlpha(0.35);
    } else {
      floodEntity.current.ellipse.material = window.Cesium.Color.RED.withAlpha(0.20);
    }
  }, [waterLevel]);

  // Update Citizen Coordinates dynamically
  useEffect(() => {
    if (!viewerRef.current) return;
    const viewer = viewerRef.current;
    const Cesium = window.Cesium;

    citizens.forEach(c => {
      let ent = citizenEntities.current[c.id];
      const pos = Cesium.Cartesian3.fromDegrees(c.lng, c.lat);

      if (!ent) {
        // Create new citizen node
        ent = viewer.entities.add({
          position: pos,
          point: {
            pixelSize: 8,
            color: Cesium.Color.YELLOW,
            outlineColor: Cesium.Color.BLACK,
            outlineWidth: 1
          }
        });
        citizenEntities.current[c.id] = ent;
      } else {
        // Update position
        ent.position = pos;
      }

      // Update color based on safety status
      if (c.status === 'rescued') {
        ent.point.color = Cesium.Color.GREEN;
      } else if (c.status === 'stuck') {
        ent.point.color = Cesium.Color.RED;
      } else {
        ent.point.color = Cesium.Color.YELLOW;
      }
    });

    // Clean up citizens that left the simulator
    if (citizens.length === 0) {
      Object.keys(citizenEntities.current).forEach(id => {
        viewer.entities.remove(citizenEntities.current[id]);
      });
      citizenEntities.current = {};
    }
  }, [citizens]);

  // Update Emergency Shuttles
  useEffect(() => {
    if (!viewerRef.current) return;
    const viewer = viewerRef.current;
    const Cesium = window.Cesium;

    shuttles.forEach(s => {
      let ent = shuttleEntities.current[s.id];
      const pos = Cesium.Cartesian3.fromDegrees(s.lng, s.lat);

      if (!ent) {
        ent = viewer.entities.add({
          position: pos,
          point: {
            pixelSize: 12,
            color: Cesium.Color.CYAN,
            outlineColor: Cesium.Color.WHITE,
            outlineWidth: 2
          },
          label: {
            text: '🚌 Shuttle',
            font: '10px monospace',
            fillColor: Cesium.Color.WHITE,
            pixelOffset: new Cesium.Cartesian2(0, -15)
          }
        });
        shuttleEntities.current[s.id] = ent;
      } else {
        ent.position = pos;
      }
    });

    if (shuttles.length === 0) {
      Object.keys(shuttleEntities.current).forEach(id => {
        viewer.entities.remove(shuttleEntities.current[id]);
      });
      shuttleEntities.current = {};
    }
  }, [shuttles]);

  return (
    <div style={{ position: 'relative', width: '100%', height: '100%' }}>
      <div ref={containerRef} style={{ width: '100%', height: '100%', borderRadius: 'inherit' }} />
      
      {/* 3D Map Overlay Floating HUD */}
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
        fontSize: '0.8rem'
      }}>
        <div style={{ fontWeight: 'bold', color: 'var(--primary)', marginBottom: '6px' }}>🗺️ GEOSPATIAL telemetry</div>
        <div>LAT: {SILK_BOARD.lat}</div>
        <div>LNG: {SILK_BOARD.lng}</div>
        <div>ELEV: 890m (Bengaluru CSB)</div>
        <div style={{ marginTop: '6px', color: 'var(--text-secondary)' }}>
          ● Yellow: Citizens<br />
          ● Green: Rescued<br />
          ● Blue: Shuttles
        </div>
      </div>
    </div>
  );
}
