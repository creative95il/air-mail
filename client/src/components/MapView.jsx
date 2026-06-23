import { useEffect, useRef, useState, useCallback } from 'react';
import mapboxgl from 'mapbox-gl';
import MapboxDraw from '@mapbox/mapbox-gl-draw';
import 'mapbox-gl/dist/mapbox-gl.css';
import '@mapbox/mapbox-gl-draw/dist/mapbox-gl-draw.css';
import Toolbar from './Toolbar';

mapboxgl.accessToken = import.meta.env.VITE_MAPBOX_TOKEN;

const CLOCK_OFFSET_PX = 75;
const CLOCK_POSITIONS = [
  { label: '12', dx: 0,   dy: -1 },
  { label: '3',  dx: 1,   dy: 0  },
  { label: '6',  dx: 0,   dy: 1  },
  { label: '9',  dx: -1,  dy: 0  },
];

const DRAW_STYLES = [
  {
    id: 'gl-draw-polygon-fill',
    type: 'fill',
    filter: ['all', ['==', '$type', 'Polygon']],
    paint: { 'fill-color': '#ffffff', 'fill-opacity': 0.15 },
  },
  {
    id: 'gl-draw-polygon-stroke',
    type: 'line',
    filter: ['all', ['==', '$type', 'Polygon']],
    paint: { 'line-color': '#ffffff', 'line-width': 2, 'line-dasharray': [2, 2] },
  },
  {
    id: 'gl-draw-line',
    type: 'line',
    filter: ['all', ['==', '$type', 'LineString']],
    paint: { 'line-color': '#ffffff', 'line-width': 2, 'line-dasharray': [2, 2] },
  },
  {
    id: 'gl-draw-vertex',
    type: 'circle',
    filter: ['all', ['==', '$type', 'Point'], ['==', 'meta', 'vertex']],
    paint: { 'circle-radius': 4, 'circle-color': '#ffffff' },
  },
  {
    id: 'gl-draw-midpoint',
    type: 'circle',
    filter: ['all', ['==', '$type', 'Point'], ['==', 'meta', 'midpoint']],
    paint: { 'circle-radius': 3, 'circle-color': '#aaaaaa' },
  },
];

export default function MapView({
  myId, myColor, users, layers,
  onLocationUpdate, onLayerCreate, onLayerDelete,
}) {
  const mapContainer = useRef(null);
  const map = useRef(null);
  const draw = useRef(null);
  const userMarkers = useRef({});
  const layerMarkers = useRef({});
  const renderedLayerIds = useRef(new Set());
  const hasFlownRef = useRef(false);

  const [activeTool, setActiveTool] = useState(null);
  const [drawColor, setDrawColor] = useState('#FF6B6B');
  const [drawLabel, setDrawLabel] = useState('');
  const [mapReady, setMapReady] = useState(false);
  const [pendingClick, setPendingClick] = useState(null);
  const [numberInput, setNumberInput] = useState('');

  const activeToolRef = useRef(null);
  const drawColorRef = useRef(drawColor);
  const drawLabelRef = useRef(drawLabel);
  const onLayerCreateRef = useRef(onLayerCreate);

  useEffect(() => { activeToolRef.current = activeTool; }, [activeTool]);
  useEffect(() => { drawColorRef.current = drawColor; }, [drawColor]);
  useEffect(() => { drawLabelRef.current = drawLabel; }, [drawLabel]);
  useEffect(() => { onLayerCreateRef.current = onLayerCreate; }, [onLayerCreate]);

  // Initialize map
  useEffect(() => {
    if (map.current) return;

    map.current = new mapboxgl.Map({
      container: mapContainer.current,
      style: 'mapbox://styles/mapbox/satellite-streets-v12',
      center: [34.7818, 31.9],
      zoom: 13,
      attributionControl: false,
    });

    draw.current = new MapboxDraw({
      displayControlsDefault: false,
      styles: DRAW_STYLES,
    });

    map.current.addControl(draw.current);
    map.current.addControl(new mapboxgl.NavigationControl({ showCompass: true }), 'bottom-right');
    map.current.addControl(
      new mapboxgl.AttributionControl({ compact: true }),
      'bottom-left'
    );

    map.current.on('load', () => setMapReady(true));

    map.current.on('draw.create', (e) => {
      const feature = e.features[0];
      draw.current.deleteAll();
      const type = feature.geometry.type === 'Polygon' ? 'polygon' : 'line';
      onLayerCreateRef.current({
        name: drawLabelRef.current || (type === 'polygon' ? 'אזור' : 'ציר'),
        type,
        color: drawColorRef.current,
        geojson: feature,
      });
      setActiveTool(null);
    });

    map.current.on('click', (e) => {
      const tool = activeToolRef.current;
      if (tool === 'number') {
        const { lng, lat } = e.lngLat;
        const point = map.current.project([lng, lat]);
        setPendingClick({ lng, lat, x: point.x, y: point.y });
        setNumberInput('');
      } else if (tool === 'clock') {
        const { lng, lat } = e.lngLat;
        const center = map.current.project([lng, lat]);
        const features = CLOCK_POSITIONS.map(({ label, dx, dy }) => {
          const px = { x: center.x + dx * CLOCK_OFFSET_PX, y: center.y + dy * CLOCK_OFFSET_PX };
          const coords = map.current.unproject([px.x, px.y]);
          return {
            type: 'Feature',
            geometry: { type: 'Point', coordinates: [coords.lng, coords.lat] },
            properties: { label },
          };
        });
        onLayerCreateRef.current({
          name: drawLabelRef.current || 'שעון',
          type: 'clock',
          color: drawColorRef.current,
          geojson: { type: 'FeatureCollection', features },
        });
        setActiveTool(null);
      }
    });

    return () => {
      Object.values(userMarkers.current).forEach((m) => m.remove());
      Object.values(layerMarkers.current).forEach((ms) => ms.forEach((m) => m.remove()));
      map.current?.remove();
      map.current = null;
    };
  }, []);

  // Cursor based on active tool
  useEffect(() => {
    if (!map.current) return;
    const canvas = map.current.getCanvas();
    if (activeTool === 'number' || activeTool === 'clock') {
      canvas.style.cursor = 'crosshair';
    } else {
      canvas.style.cursor = '';
    }
  }, [activeTool]);

  // Tool selection handler
  const handleToolSelect = useCallback((tool) => {
    if (!draw.current) return;
    draw.current.changeMode('simple_select');
    draw.current.deleteAll();
    setPendingClick(null);

    if (tool === activeTool) {
      setActiveTool(null);
      return;
    }
    setActiveTool(tool);
    if (tool === 'polygon') draw.current.changeMode('draw_polygon');
    if (tool === 'line') draw.current.changeMode('draw_line_string');
  }, [activeTool]);

  const confirmNumberMarker = useCallback(() => {
    if (!pendingClick || !numberInput.trim()) return;
    const { lng, lat } = pendingClick;
    onLayerCreateRef.current({
      name: drawLabelRef.current || `סמן ${numberInput}`,
      type: 'marker',
      color: drawColorRef.current,
      geojson: {
        type: 'Feature',
        geometry: { type: 'Point', coordinates: [lng, lat] },
        properties: { label: numberInput.trim() },
      },
    });
    setPendingClick(null);
    setNumberInput('');
    setActiveTool(null);
  }, [pendingClick, numberInput]);

  // Geolocation
  useEffect(() => {
    if (!navigator.geolocation) return;
    const watchId = navigator.geolocation.watchPosition(
      ({ coords }) => {
        const { latitude: lat, longitude: lng } = coords;
        onLocationUpdate(lat, lng);
        if (!hasFlownRef.current && map.current) {
          hasFlownRef.current = true;
          map.current.flyTo({ center: [lng, lat], zoom: 16, speed: 1.2 });
        }
      },
      (err) => console.warn('GPS error:', err.message),
      { enableHighAccuracy: true, maximumAge: 4000, timeout: 15000 }
    );
    return () => navigator.geolocation.clearWatch(watchId);
  }, [onLocationUpdate]);

  // Render user markers
  useEffect(() => {
    if (!mapReady) return;

    Object.keys(userMarkers.current).forEach((id) => {
      if (!users[id]) {
        userMarkers.current[id].remove();
        delete userMarkers.current[id];
      }
    });

    Object.values(users).forEach((user) => {
      if (!user.location) return;
      const { lat, lng } = user.location;
      if (userMarkers.current[user.id]) {
        userMarkers.current[user.id].setLngLat([lng, lat]);
      } else {
        const el = makeUserMarkerEl(user);
        userMarkers.current[user.id] = new mapboxgl.Marker({ element: el })
          .setLngLat([lng, lat])
          .addTo(map.current);
      }
      // Keep 'me' marker's pulse in sync
      const el = userMarkers.current[user.id].getElement();
      if (user.id === myId) el.classList.add('me');
      else el.classList.remove('me');
    });
  }, [users, myId, mapReady]);

  // Render layers
  useEffect(() => {
    if (!mapReady) return;

    const currentIds = new Set(layers.map((l) => l.id));

    renderedLayerIds.current.forEach((id) => {
      if (!currentIds.has(id)) {
        removeLayerFromMap(id);
        renderedLayerIds.current.delete(id);
      }
    });

    layers.forEach((layer) => {
      if (!renderedLayerIds.current.has(layer.id)) {
        addLayerToMap(layer);
        renderedLayerIds.current.add(layer.id);
      }
    });
  }, [layers, mapReady]);

  function addLayerToMap(layer) {
    if (!map.current) return;
    const sid = `src-${layer.id}`;

    if (layer.type === 'marker') {
      const { coordinates } = layer.geojson.geometry;
      const el = makeTextMarkerEl(layer.geojson.properties.label, layer.color);
      const marker = new mapboxgl.Marker({ element: el })
        .setLngLat(coordinates)
        .addTo(map.current);
      layerMarkers.current[layer.id] = [marker];
      return;
    }

    if (layer.type === 'clock') {
      const markers = layer.geojson.features.map((f) => {
        const el = makeTextMarkerEl(f.properties.label, layer.color);
        return new mapboxgl.Marker({ element: el })
          .setLngLat(f.geometry.coordinates)
          .addTo(map.current);
      });
      layerMarkers.current[layer.id] = markers;
      return;
    }

    if (map.current.getSource(sid)) return;

    map.current.addSource(sid, { type: 'geojson', data: layer.geojson });

    if (layer.type === 'polygon') {
      map.current.addLayer({
        id: `${sid}-fill`,
        type: 'fill',
        source: sid,
        paint: { 'fill-color': layer.color, 'fill-opacity': 0.25 },
      });
      map.current.addLayer({
        id: `${sid}-line`,
        type: 'line',
        source: sid,
        paint: { 'line-color': layer.color, 'line-width': 2.5 },
      });
    } else if (layer.type === 'line') {
      map.current.addLayer({
        id: `${sid}-line`,
        type: 'line',
        source: sid,
        paint: {
          'line-color': layer.color,
          'line-width': 3,
          'line-dasharray': [3, 1.5],
        },
        layout: { 'line-cap': 'round', 'line-join': 'round' },
      });
    }
  }

  function removeLayerFromMap(id) {
    if (!map.current) return;
    if (layerMarkers.current[id]) {
      layerMarkers.current[id].forEach((m) => m.remove());
      delete layerMarkers.current[id];
    }
    const sid = `src-${id}`;
    [`${sid}-fill`, `${sid}-line`].forEach((lid) => {
      if (map.current.getLayer(lid)) map.current.removeLayer(lid);
    });
    if (map.current.getSource(sid)) map.current.removeSource(sid);
  }

  return (
    <div className="map-section">
      <div ref={mapContainer} className="map" />

      <Toolbar
        activeTool={activeTool}
        onToolSelect={handleToolSelect}
        drawColor={drawColor}
        onColorChange={setDrawColor}
        drawLabel={drawLabel}
        onLabelChange={setDrawLabel}
      />

      {pendingClick && (
        <div
          className="number-popup"
          style={{
            left: Math.min(pendingClick.x + 12, window.innerWidth - 200),
            top: Math.min(pendingClick.y - 20, window.innerHeight - 100),
          }}
        >
          <input
            className="number-popup-input"
            type="text"
            value={numberInput}
            onChange={(e) => setNumberInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') confirmNumberMarker();
              if (e.key === 'Escape') { setPendingClick(null); setActiveTool(null); }
            }}
            placeholder="טקסט / מספר"
            dir="rtl"
            autoFocus
            maxLength={10}
          />
          <button className="number-popup-ok" onClick={confirmNumberMarker}>✓</button>
          <button className="number-popup-cancel" onClick={() => { setPendingClick(null); setActiveTool(null); }}>✕</button>
        </div>
      )}
    </div>
  );
}

function makeUserMarkerEl(user) {
  const el = document.createElement('div');
  el.className = 'user-marker';
  el.innerHTML = `
    <div class="user-marker-pulse" style="border-color:${user.color}"></div>
    <div class="user-marker-dot" style="background:${user.color}"></div>
    <div class="user-marker-name" style="background:${user.color}">${user.name}</div>
  `;
  return el;
}

function makeTextMarkerEl(text, color) {
  const el = document.createElement('div');
  el.className = 'text-marker';
  el.textContent = text;
  el.style.setProperty('--c', color);
  return el;
}
