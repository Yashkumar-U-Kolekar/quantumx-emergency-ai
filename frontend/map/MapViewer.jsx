import React, { useEffect, useRef } from 'react';

export default function MapViewer({ citizens, shuttles, waterLevel, selectedRouteIndex, interventionActive }) {
  const containerRef = useRef(null);
  const viewerRef = useRef(null);
  
  // Cache references for dynamic entities
  const citizenEntities = useRef({});
  const shuttleEntities = useRef({});
  const floodEntity = useRef(null);
  const routeEntities = useRef([]);
  const metroLineEntity = useRef(null);
  const metroMarkerEntity = useRef(null);
  const ambulanceRouteEntity = useRef(null);
  
  // Coordinate references (Bengaluru South-East Sector)
  const SILK_BOARD = { lat: 12.9176, lng: 77.6244 };
  const HSR_BYPASS = { lat: 12.9120, lng: 77.6380 };
  const BTM_SPAWN = { lat: 12.9160, lng: 77.6080 };
  
  // Key Hospital Coordinates
  const HOSPITALS = [
    { name: "🏥 St. John's Medical College Hospital", lat: 12.9290, lng: 77.6200, status: "Active Triage Hub" },
    { name: "🏥 Apollo Hospital Jayanagar", lat: 12.9150, lng: 77.5900, status: "Standby Capacity" },
    { name: "🏥 Narayana Health HSR Clinic", lat: 12.9090, lat: 12.9090, lng: 77.6430, status: "Active Clinic" }
  ];

  // Flood Prone / Active Runoff Lakes
  const FLOOD_ZONES = [
    { name: "⚠️ Madiwala Lake Runoff Zone", lat: 12.9215, lng: 77.6180, radius: 450.0 },
    { name: "⚠️ Agara Lake Overflow Basin", lat: 12.9250, lng: 77.6480, radius: 350.0 }
  ];

  useEffect(() => {
    if (!containerRef.current || !window.Cesium) return;

    const Cesium = window.Cesium;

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

    // Hide default credits
    if (viewer.bottomContainer) {
      viewer.bottomContainer.style.display = 'none';
    }

    // Disable orbiting/tilting/free-look to enforce a stable command-center overview (pan and zoom only)
    viewer.scene.screenSpaceCameraController.enableRotate = false;
    viewer.scene.screenSpaceCameraController.enableTilt = false;
    viewer.scene.screenSpaceCameraController.enableLook = false;
    
    // Disable automatic tracking of entities on double click
    viewer.screenSpaceEventHandler.removeInputAction(Cesium.ScreenSpaceEventType.LEFT_DOUBLE_CLICK);

    // Set camera viewpoint centered over Bengaluru Central Silk Board (45 deg angle tilt)
    viewer.camera.setView({
      destination: Cesium.Cartesian3.fromDegrees(
        SILK_BOARD.lng,
        SILK_BOARD.lat - 0.015,
        2500.0
      ),
      orientation: {
        heading: Cesium.Math.toRadians(0.0),
        pitch: Cesium.Math.toRadians(-45.0),
        roll: 0.0
      }
    });

    // -------------------------------------------------------------
    // 1. Render Static Hospitals as Billboards and Markers
    // -------------------------------------------------------------
    HOSPITALS.forEach(h => {
      viewer.entities.add({
        position: Cesium.Cartesian3.fromDegrees(h.lng, h.lat),
        point: {
          pixelSize: 10,
          color: Cesium.Color.RED,
          outlineColor: Cesium.Color.WHITE,
          outlineWidth: 2
        },
        label: {
          text: `${h.name}\n[${h.status}]`,
          font: 'bold 11px monospace',
          fillColor: Cesium.Color.WHITE,
          outlineColor: Cesium.Color.BLACK,
          outlineWidth: 2,
          style: Cesium.LabelStyle.FILL_AND_OUTLINE,
          pixelOffset: new Cesium.Cartesian2(0, -22),
          horizontalOrigin: Cesium.HorizontalOrigin.CENTER
        }
      });
    });

    // -------------------------------------------------------------
    // 2. Render Secondary Flood Zones (Madiwala / Agara)
    // -------------------------------------------------------------
    FLOOD_ZONES.forEach(zone => {
      viewer.entities.add({
        position: Cesium.Cartesian3.fromDegrees(zone.lng, zone.lat),
        ellipse: {
          semiMajorAxis: zone.radius,
          semiMinorAxis: zone.radius,
          material: Cesium.Color.ORANGE.withAlpha(0.18),
          outline: true,
          outlineColor: Cesium.Color.ORANGE,
          height: 0
        },
        label: {
          text: zone.name,
          font: '9px monospace',
          fillColor: Cesium.Color.GOLD,
          pixelOffset: new Cesium.Cartesian2(0, 0)
        }
      });
    });

    // -------------------------------------------------------------
    // 3. Render Metro Yellow Line Track
    // -------------------------------------------------------------
    metroLineEntity.current = viewer.entities.add({
      polyline: {
        positions: Cesium.Cartesian3.fromDegreesArray([
          77.5830, 12.9210, // RV Road
          77.6080, 12.9160, // BTM Layout
          SILK_BOARD.lng, SILK_BOARD.lat, // Silk Board
          77.6380, 12.9120  // HSR Layout
        ]),
        width: 5,
        material: Cesium.Color.YELLOW.withAlpha(0.7)
      }
    });

    // -------------------------------------------------------------
    // 4. Render Static Ambulance Evacuation Corridor (Ready State)
    // -------------------------------------------------------------
    ambulanceRouteEntity.current = viewer.entities.add({
      polyline: {
        positions: Cesium.Cartesian3.fromDegreesArray([
          SILK_BOARD.lng, SILK_BOARD.lat,
          77.6200, 12.9290 // Route to St. John's Hospital
        ]),
        width: 3,
        material: new Cesium.PolylineDashMaterialProperty({
          color: Cesium.Color.CYAN.withAlpha(0.4),
          dashLength: 10
        })
      }
    });

    // -------------------------------------------------------------
    // 5. Draw Candidate Evacuation Corridor Routes
    // -------------------------------------------------------------
    // Route A: Silk Board Underpass Route (Floods)
    const routeA = viewer.entities.add({
      polyline: {
        positions: Cesium.Cartesian3.fromDegreesArray([
          BTM_SPAWN.lng, BTM_SPAWN.lat,
          SILK_BOARD.lng, SILK_BOARD.lat
        ]),
        width: 4,
        material: Cesium.Color.RED.withAlpha(0.6)
      }
    });

    // Route B: HSR Layout Bypass Route (Safe Zone)
    const routeB = viewer.entities.add({
      polyline: {
        positions: Cesium.Cartesian3.fromDegreesArray([
          BTM_SPAWN.lng, BTM_SPAWN.lat,
          HSR_BYPASS.lng, HSR_BYPASS.lat
        ]),
        width: 4,
        material: Cesium.Color.GRAY.withAlpha(0.6)
      }
    });

    // Route C: Madiwala Road (Congested alternative)
    const routeC = viewer.entities.add({
      polyline: {
        positions: Cesium.Cartesian3.fromDegreesArray([
          BTM_SPAWN.lng, BTM_SPAWN.lat,
          SILK_BOARD.lng - 0.005, SILK_BOARD.lat + 0.005
        ]),
        width: 4,
        material: Cesium.Color.ORANGE.withAlpha(0.6)
      }
    });

    routeEntities.current = [routeA, routeB, routeC];

    // -------------------------------------------------------------
    // 6. Create Primary CSB Flood Ellipse Overlay
    // -------------------------------------------------------------
    floodEntity.current = viewer.entities.add({
      position: Cesium.Cartesian3.fromDegrees(SILK_BOARD.lng, SILK_BOARD.lat),
      ellipse: {
        semiMajorAxis: 10.0,
        semiMinorAxis: 10.0,
        material: Cesium.Color.RED.withAlpha(0.25),
        outline: true,
        outlineColor: Cesium.Color.RED,
        height: 0
      }
    });

    return () => {
      viewer.destroy();
    };
  }, []);

  // -------------------------------------------------------------
  // Dynamic Side Effects on State Update
  // -------------------------------------------------------------

  // Metro Disruption & Ambulance Corridor Glow Updates
  useEffect(() => {
    if (!viewerRef.current || !metroLineEntity.current) return;
    const Cesium = window.Cesium;
    const viewer = viewerRef.current;

    if (waterLevel > 0.6) {
      // Disrupted Metro Yellow Line: Turn dashed red
      metroLineEntity.current.polyline.material = new Cesium.PolylineDashMaterialProperty({
        color: Cesium.Color.RED,
        dashLength: 16
      });
      
      // Place a suspension marker billboard if not already present
      if (!metroMarkerEntity.current) {
        metroMarkerEntity.current = viewer.entities.add({
          position: Cesium.Cartesian3.fromDegrees(SILK_BOARD.lng, SILK_BOARD.lat + 0.002),
          label: {
            text: "🚨 METRO SYSTEM DISRUPTED",
            font: "bold 11px sans-serif",
            fillColor: Cesium.Color.RED,
            outlineColor: Cesium.Color.BLACK,
            outlineWidth: 3,
            style: Cesium.LabelStyle.FILL_AND_OUTLINE,
            pixelOffset: new Cesium.Cartesian2(0, 0)
          }
        });
      }
    } else {
      // Normal Operation
      metroLineEntity.current.polyline.material = Cesium.Color.YELLOW.withAlpha(0.7);
      if (metroMarkerEntity.current) {
        viewer.entities.remove(metroMarkerEntity.current);
        metroMarkerEntity.current = null;
      }
    }

    // Ambulance route glow updates (activate on T>=25s / intervention active)
    if (interventionActive && ambulanceRouteEntity.current) {
      ambulanceRouteEntity.current.polyline.width = 6;
      ambulanceRouteEntity.current.polyline.material = new Cesium.PolylineGlowMaterialProperty({
        glowPower: 0.35,
        color: Cesium.Color.CYAN
      });
    } else if (ambulanceRouteEntity.current) {
      ambulanceRouteEntity.current.polyline.width = 3;
      ambulanceRouteEntity.current.polyline.material = new Cesium.PolylineDashMaterialProperty({
        color: Cesium.Color.CYAN.withAlpha(0.4),
        dashLength: 10
      });
    }
  }, [waterLevel, interventionActive]);

  // Solver Route Selection Updates
  useEffect(() => {
    if (!viewerRef.current || routeEntities.current.length === 0) return;
    const Cesium = window.Cesium;

    routeEntities.current.forEach((entity, index) => {
      if (index === selectedRouteIndex) {
        // Render optimal bypass route with high intensity glow corridor
        entity.polyline.width = 8;
        entity.polyline.material = new Cesium.PolylineGlowMaterialProperty({
          glowPower: 0.3,
          color: Cesium.Color.SPRINGGREEN
        });
      } else if (index === 0 && waterLevel > 0.8) {
        // Render flooded Route A (Silk Board Underpass) with solid red warning
        entity.polyline.width = 4;
        entity.polyline.material = Cesium.Color.RED;
      } else {
        // De-emphasize inactive candidate routes
        entity.polyline.width = 4;
        entity.polyline.material = index === 2 ? Cesium.Color.ORANGE.withAlpha(0.3) : Cesium.Color.GRAY.withAlpha(0.3);
      }
    });
  }, [selectedRouteIndex, waterLevel]);

  // Waterlogged Area Scaling
  useEffect(() => {
    if (!viewerRef.current || !floodEntity.current) return;
    
    const radius = Math.max(10.0, waterLevel * 500.0);
    floodEntity.current.ellipse.semiMajorAxis = radius;
    floodEntity.current.ellipse.semiMinorAxis = radius;
    
    if (waterLevel > 1.2) {
      floodEntity.current.ellipse.material = window.Cesium.Color.RED.withAlpha(0.35);
    } else {
      floodEntity.current.ellipse.material = window.Cesium.Color.RED.withAlpha(0.20);
    }
  }, [waterLevel]);

  // Citizen Point Updates
  useEffect(() => {
    if (!viewerRef.current) return;
    const viewer = viewerRef.current;
    const Cesium = window.Cesium;

    citizens.forEach(c => {
      let ent = citizenEntities.current[c.id];
      const pos = Cesium.Cartesian3.fromDegrees(c.lng, c.lat);

      if (!ent) {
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
        ent.position = pos;
      }

      if (c.status === 'rescued') {
        ent.point.color = Cesium.Color.GREEN;
      } else if (c.status === 'stuck') {
        ent.point.color = Cesium.Color.RED;
      } else {
        ent.point.color = Cesium.Color.YELLOW;
      }
    });

    if (citizens.length === 0) {
      Object.keys(citizenEntities.current).forEach(id => {
        viewer.entities.remove(citizenEntities.current[id]);
      });
      citizenEntities.current = {};
    }
  }, [citizens]);

  // Emergency Shuttle Updates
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
          ● Blue: Shuttles<br />
          ● Orange Basin: Lake Runoff<br />
          ● Green Polyline: Evacuation Corridor<br />
          ● Cyan Polyline: Ambulance Route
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
        gap: '8px'
      }}>
        <div style={{ fontWeight: 'bold', color: 'var(--danger)', borderBottom: '1px solid rgba(255, 255, 255, 0.1)', paddingBottom: '4px' }}>
          🏥 HOSPITAL TRIAGE STATUS
        </div>
        
        {/* St. John's Hospital */}
        <div>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 'bold' }}>
            <span>St. John's Hospital</span>
            <span style={{ color: 'var(--danger)' }}>CRITICAL</span>
          </div>
          <div style={{ fontSize: '0.7rem', color: 'var(--text-secondary)' }}>
            BEDS: {Math.min(50, 32 + (interventionActive ? Math.floor(citizens.filter(c => c.status === 'rescued').length * 0.6) : 0))}/50
          </div>
          <div style={{ fontSize: '0.7rem', color: 'var(--text-secondary)' }}>
            TRAUMA UNITS: 4 Active
          </div>
        </div>

        {/* Apollo Hospital */}
        <div style={{ borderTop: '1px solid rgba(255, 255, 255, 0.05)', paddingTop: '6px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 'bold' }}>
            <span>Apollo Jayanagar</span>
            <span style={{ color: 'var(--warning)' }}>STANDBY</span>
          </div>
          <div style={{ fontSize: '0.7rem', color: 'var(--text-secondary)' }}>
            BEDS: 15/30
          </div>
          <div style={{ fontSize: '0.7rem', color: 'var(--text-secondary)' }}>
            TRAUMA UNITS: 2 Active
          </div>
        </div>

        {/* Narayana Clinic */}
        <div style={{ borderTop: '1px solid rgba(255, 255, 255, 0.05)', paddingTop: '6px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 'bold' }}>
            <span>Narayana HSR</span>
            <span style={{ color: 'var(--success)' }}>NOMINAL</span>
          </div>
          <div style={{ fontSize: '0.7rem', color: 'var(--text-secondary)' }}>
            BEDS: 8/12
          </div>
          <div style={{ fontSize: '0.7rem', color: 'var(--text-secondary)' }}>
            TRAUMA UNITS: 1 Active
          </div>
        </div>
      </div>
    </div>
  );
}
