import { useEffect, useRef, useState, useCallback } from 'react';
import mapboxgl from 'mapbox-gl';
import 'mapbox-gl/dist/mapbox-gl.css';

mapboxgl.accessToken = import.meta.env.VITE_MAPBOX_TOKEN;

export default function MapView({
  myId, myColor, users,
  onLocationUpdate,
}) {
  const mapContainer = useRef(null);
  const map = useRef(null);
  const userMarkers = useRef({});
  const hasFlownRef = useRef(false);

  const [mapReady, setMapReady] = useState(false);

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

    map.current.addControl(new mapboxgl.NavigationControl({ showCompass: true }), 'bottom-right');
    map.current.addControl(
      new mapboxgl.AttributionControl({ compact: true }),
      'bottom-left'
    );

    map.current.on('load', () => setMapReady(true));

    return () => {
      Object.values(userMarkers.current).forEach((m) => m.remove());
      map.current?.remove();
      map.current = null;
    };
  }, []);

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

  return (
    <div className="map-section">
      <div ref={mapContainer} className="map" />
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
