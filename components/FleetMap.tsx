import React, { useEffect } from 'react';
import { DriverProfile, ReadinessStatus } from '../types';
import { MapContainer, TileLayer, Marker, Popup, useMap } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import L from 'leaflet';

// Fix for default marker icon in React-Leaflet
delete (L.Icon.Default.prototype as any)._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png',
  iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
});

interface FleetMapProps {
  drivers: DriverProfile[];
  onSelectDriver: (driver: DriverProfile) => void;
  focusedLocation?: [number, number] | null;
}

const MapUpdater: React.FC<{ center: [number, number] }> = ({ center }) => {
  const map = useMap();
  useEffect(() => {
    if (center && typeof center[0] === 'number' && typeof center[1] === 'number') {
      map.setView(center, 15); // Closer zoom when focused
    }
  }, [center, map]);
  return null;
}

export const FleetMap: React.FC<FleetMapProps> = ({ drivers, onSelectDriver, focusedLocation }) => {
  const [viewCenter, setViewCenter] = React.useState<[number, number]>([-23.5505, -46.6333]);
  const [hasUserLocation, setHasUserLocation] = React.useState(false);

  // Ref to track if we have already auto-centered on a driver to prevent jumping
  const hasAutoCenteredRef = React.useRef(false);

  // Handle Initial Centering and Focused Location
  useEffect(() => {
    // 1. Explicit Focus (High Priority) - Always allow manual focus override
    if (focusedLocation) {
      setViewCenter(focusedLocation);
      return;
    }

    // 2. Auto-center on first ONLINE driver (One-time only)
    if (!hasAutoCenteredRef.current && !hasUserLocation && drivers.length > 0) {
      // Find first online driver with valid location
      const onlineDriver = drivers.find(d => d.isOnline && d.lat && d.lng);

      // If found, center on them
      if (onlineDriver && onlineDriver.lat && onlineDriver.lng) {
        setViewCenter([onlineDriver.lat, onlineDriver.lng]);
        hasAutoCenteredRef.current = true; // Mark as done so we don't jump around later
        return;
      }

      // Fallback: If no online driver, try any driver with location (optional, or just wait)
      const anyDriver = drivers.find(d => d.lat && d.lng);
      if (anyDriver && anyDriver.lat && anyDriver.lng) {
        setViewCenter([anyDriver.lat, anyDriver.lng]);
        hasAutoCenteredRef.current = true;
        return;
      }
    }

    // 3. Browser Location (Fallback if no drivers found yet)
    if (!hasUserLocation && !hasAutoCenteredRef.current) {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          setViewCenter([pos.coords.latitude, pos.coords.longitude]);
          setHasUserLocation(true);
        },
        (err) => console.log("Map geolocation denied/error", err)
      );
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [focusedLocation, drivers]); // Re-check when drivers update (e.g. status change) BUT guarded by hasAutoCenteredRef

  const getMarkerIcon = (status: ReadinessStatus) => {
    let color = 'gray';
    if (status === ReadinessStatus.FIT) color = 'green';
    if (status === ReadinessStatus.WARNING) color = 'orange';
    if (status === ReadinessStatus.UNFIT) color = 'red';

    // Custom SVG Icon could be used here. For now using default.
    return new L.Icon({
      iconUrl: `https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-${color}.png`,
      shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
      iconSize: [25, 41],
      iconAnchor: [12, 41],
      popupAnchor: [1, -34],
      shadowSize: [41, 41]
    });
  };

  return (
    <div className="relative w-full h-[600px] bg-slate-900 rounded-3xl overflow-hidden shadow-2xl border border-slate-800 z-0">
      <MapContainer
        center={viewCenter}
        zoom={12}
        style={{ height: '100%', width: '100%' }}
        scrollWheelZoom={true}
      >
        <MapUpdater center={viewCenter} />
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          className="map-tiles"
        />



        {drivers.map(driver => {
          if (!driver.lat || !driver.lng) return null;
          return (
            <Marker
              key={driver.id}
              position={[driver.lat, driver.lng]}
              icon={getMarkerIcon(driver.status)}
              eventHandlers={{
                click: () => onSelectDriver(driver),
              }}
            >
              <Popup>
                <div className="text-slate-900">
                  <strong>{driver.name}</strong><br />
                  Plate: {driver.vehiclePlate}<br />
                  Status: <span className={driver.status === ReadinessStatus.FIT ? 'text-green-600 font-bold' : 'text-red-600 font-bold'}>{driver.status}</span>
                </div>
              </Popup>
            </Marker>
          )
        })}
      </MapContainer>
    </div>
  );
};