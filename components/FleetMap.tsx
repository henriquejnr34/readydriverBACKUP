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
}

// Component to recenter map when driver coordinates update
const MapUpdater: React.FC<{ drivers: DriverProfile[] }> = ({ drivers }) => {
  const map = useMap();
  useEffect(() => {
    if (drivers.length > 0 && drivers[0].lat && drivers[0].lng) {
      map.setView([drivers[0].lat, drivers[0].lng], 13);
    }
  }, [drivers, map]);
  return null;
}

export const FleetMap: React.FC<FleetMapProps> = ({ drivers, onSelectDriver }) => {
  const centerLat = drivers.length > 0 && drivers[0].lat ? drivers[0].lat : -23.5505;
  const centerLng = drivers.length > 0 && drivers[0].lng ? drivers[0].lng : -46.6333;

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
        center={[centerLat, centerLng]}
        zoom={12}
        style={{ height: '100%', width: '100%' }}
        scrollWheelZoom={true}
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          className="map-tiles"
        />

        <MapUpdater drivers={drivers} />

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