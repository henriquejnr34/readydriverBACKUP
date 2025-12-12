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

  // Handle Initial Centering and Focused Location
  useEffect(() => {
    // 1. Explicit Focus (High Priority)
    if (focusedLocation) {
      setViewCenter(focusedLocation);
      return;
    }

    // 2. Initial Geolocation (Only if not already set by user location or previous load)
    // We check if viewCenter is still default BEFORE trying to move it automatically based on drivers
    // But actually, we only want to auto-center on the first driver ONCE.
    if (!hasUserLocation && drivers.length > 0 && drivers[0].lat && drivers[0].lng) {
      // Only jump to first driver if we haven't found user location yet AND we are seemingly at default
      // A better approach: Just ignore drivers for auto-centering to avoid jumping. 
      // Let's rely on browser geolocation for "Me" or default.
      // Or, ONLY do this if we specifically want to 'follow' fleet. 
      // For now, let's REMOVE the auto-jump to drivers[0] to prevent the 'bugou tudo' loop.
    }

    // 3. Browser Location (Once)
    if (!hasUserLocation) {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          setViewCenter([pos.coords.latitude, pos.coords.longitude]);
          setHasUserLocation(true);
        },
        (err) => console.log("Map geolocation denied/error", err)
      );
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [focusedLocation]); // Removed 'drivers' and 'hasUserLocation' from dependency to prevent loops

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