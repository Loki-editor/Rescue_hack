import React, { useState } from 'react';
import { MapContainer, TileLayer, Marker, Popup, Polyline, useMap } from 'react-leaflet';
import L from 'leaflet';
import { useAppContext } from '../context/AppContext';
import { 
  Activity, 
  MapPin, 
  Navigation, 
  AlertCircle, 
  CheckCircle2, 
  Clock, 
  Phone,
  LogOut,
  ChevronRight
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { useNavigate } from 'react-router-dom';
import { auth } from '../firebase';

const ambulanceIcon = L.divIcon({
  html: `<div class="bg-blue-500 w-4 h-4 rounded-full border-2 border-white shadow-lg shadow-blue-500/50"></div>`,
  className: '',
  iconSize: [16, 16],
  iconAnchor: [8, 8]
});

const sosIcon = L.divIcon({
  html: `<div class="pulsing-marker w-6 h-6 rounded-full border-2 border-white bg-red-500"></div>`,
  className: '',
  iconSize: [24, 24],
  iconAnchor: [12, 12]
});

const MapCenterer: React.FC<{ center: [number, number] }> = ({ center }) => {
  const map = useMap();
  React.useEffect(() => {
    map.setView(center, map.getZoom());
  }, [center, map]);
  return null;
};

const AdminDashboard: React.FC = () => {
  const { fleet, activeSOS, dispatchAmbulance, setRole, resetSOS } = useAppContext();
  const navigate = useNavigate();
  const [selectedAmbulance, setSelectedAmbulance] = useState<string | null>(null);

  const handleLogout = async () => {
    await auth.signOut();
    localStorage.removeItem('rescue_link_guest');
    localStorage.removeItem('rescue_link_role');
    localStorage.removeItem('rescue_link_active_sos');
    setRole(null);
    navigate('/');
  };

  const handleDispatch = async () => {
    if (!activeSOS) return;
    
    // Find nearest available ambulance
    const available = fleet.filter(a => a.status === 'Available');
    if (available.length === 0) return;

    const nearest = available.reduce((prev, curr) => {
      const distPrev = Math.sqrt(Math.pow(prev.location[0] - activeSOS.location[0], 2) + Math.pow(prev.location[1] - activeSOS.location[1], 2));
      const distCurr = Math.sqrt(Math.pow(curr.location[0] - activeSOS.location[0], 2) + Math.pow(curr.location[1] - activeSOS.location[1], 2));
      return distPrev < distCurr ? prev : curr;
    });

    await dispatchAmbulance(nearest.id, activeSOS.id);
  };

  return (
    <div className="flex h-screen bg-[#0a0a0a] text-white overflow-hidden font-sans">
      {/* Sidebar */}
      <aside className="w-[400px] border-r border-white/10 flex flex-col bg-[#0f0f0f] z-20 shadow-2xl">
        <div className="p-6 border-b border-white/10 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="bg-red-500 p-2 rounded-lg">
              <Activity className="w-5 h-5 text-white" />
            </div>
            <h1 className="text-xl font-bold tracking-tight">Dispatch Center</h1>
          </div>
          <button onClick={handleLogout} className="text-white/40 hover:text-white transition-colors">
            <LogOut className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-6">
          {/* SOS Queue */}
          <section>
            <div className="flex items-center justify-between mb-4 px-2">
              <h2 className="text-xs font-bold uppercase tracking-widest text-white/40">Incoming SOS</h2>
              {activeSOS && activeSOS.status === 'Pending' && (
                <span className="flex h-2 w-2 rounded-full bg-red-500 animate-ping"></span>
              )}
            </div>
            
            <AnimatePresence mode="wait">
              {activeSOS ? (
                <motion.div
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: 20 }}
                  className={`p-4 rounded-2xl border ${activeSOS.status === 'Pending' ? 'bg-red-500/10 border-red-500/30' : 'bg-green-500/10 border-green-500/30'}`}
                >
                  <div className="flex justify-between items-start mb-3">
                    <div>
                      <h3 className="font-bold text-lg">{activeSOS.userName}</h3>
                      <p className="text-xs text-white/50">ID: {activeSOS.id}</p>
                    </div>
                    <div className={`px-2 py-1 rounded text-[10px] font-bold uppercase ${activeSOS.status === 'Pending' ? 'bg-red-500 text-white' : 'bg-green-500 text-white'}`}>
                      {activeSOS.status}
                    </div>
                  </div>
                  
                  <div className="flex items-center gap-2 text-sm text-white/70 mb-4">
                    <MapPin className="w-4 h-4" />
                    <span>Lat: {activeSOS.location[0].toFixed(4)}, Lng: {activeSOS.location[1].toFixed(4)}</span>
                  </div>

                  {activeSOS.medicalInfo && (
                    <div className="mb-4 p-3 bg-white/5 rounded-xl border border-white/10 space-y-2">
                      <div className="flex items-center gap-2 text-xs font-bold text-red-400 uppercase tracking-wider">
                        <Activity className="w-3 h-3" />
                        Medical Info
                      </div>
                      <div className="grid grid-cols-2 gap-2 text-[10px]">
                        <div>
                          <p className="text-white/30 uppercase">Blood Type</p>
                          <p className="font-bold">{activeSOS.medicalInfo.bloodType}</p>
                        </div>
                        <div>
                          <p className="text-white/30 uppercase">Allergies</p>
                          <p className="font-bold truncate">{activeSOS.medicalInfo.allergies}</p>
                        </div>
                      </div>
                      <div>
                        <p className="text-[10px] text-white/30 uppercase">Conditions</p>
                        <p className="text-[10px] font-medium line-clamp-2">{activeSOS.medicalInfo.conditions}</p>
                      </div>
                    </div>
                  )}

                  {activeSOS.status === 'Pending' ? (
                    <button
                      onClick={handleDispatch}
                      className="w-full bg-red-500 hover:bg-red-600 text-white font-bold py-3 rounded-xl transition-all shadow-lg shadow-red-500/20 flex items-center justify-center gap-2"
                    >
                      <Navigation className="w-4 h-4" />
                      Auto-Dispatch Nearest
                    </button>
                  ) : (
                    <div className="flex items-center gap-2 text-green-500 font-medium text-sm">
                      <CheckCircle2 className="w-4 h-4" />
                      Ambulance {activeSOS.assignedAmbulanceId} Dispatched
                    </div>
                  )}
                </motion.div>
              ) : (
                <div className="text-center py-10 border-2 border-dashed border-white/5 rounded-2xl">
                  <AlertCircle className="w-8 h-8 text-white/10 mx-auto mb-2" />
                  <p className="text-white/20 text-sm">No active SOS requests</p>
                </div>
              )}
            </AnimatePresence>
          </section>

          {/* Fleet Status */}
          <section>
            <h2 className="text-xs font-bold uppercase tracking-widest text-white/40 mb-4 px-2">Active Fleet</h2>
            <div className="space-y-3">
              {fleet.map(amb => (
                <button
                  key={amb.id}
                  onClick={() => setSelectedAmbulance(amb.id)}
                  className={`w-full p-4 rounded-2xl border transition-all text-left ${selectedAmbulance === amb.id ? 'bg-white/10 border-white/20 ring-1 ring-white/20' : 'bg-white/5 border-white/5 hover:border-white/10'}`}
                >
                  <div className="flex justify-between items-center mb-2">
                    <span className="font-bold">{amb.id}</span>
                    <span className={`text-[10px] px-2 py-0.5 rounded-full font-bold uppercase ${
                      amb.status === 'Available' ? 'bg-blue-500/20 text-blue-400' : 'bg-yellow-500/20 text-yellow-400'
                    }`}>
                      {amb.status}
                    </span>
                  </div>
                  <div className="grid grid-cols-2 gap-2 text-[11px] text-white/40">
                    <div className="flex items-center gap-1">
                      <Clock className="w-3 h-3" />
                      <span>ETA: {amb.eta || '--'}m</span>
                    </div>
                    <div className="flex items-center gap-1">
                      <Phone className="w-3 h-3" />
                      <span>{amb.plate}</span>
                    </div>
                  </div>
                </button>
              ))}
            </div>
          </section>
        </div>

        <div className="p-4 border-t border-white/10 bg-black/20">
          <button 
            onClick={async () => await resetSOS()}
            className="w-full py-2 text-xs text-white/30 hover:text-white/60 transition-colors uppercase tracking-widest font-bold"
          >
            Reset Simulation
          </button>
        </div>
      </aside>

      {/* Map */}
      <main className="flex-1 relative">
        <MapContainer 
          center={[40.7306, -73.9352]} 
          zoom={13} 
          className="h-full w-full"
          zoomControl={false}
        >
          <TileLayer
            url="https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png"
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attributions">CARTO</a>'
          />
          
          {activeSOS && (
            <>
              <Marker position={activeSOS.location} icon={sosIcon}>
                <Popup>
                  <div className="text-black font-bold">SOS: {activeSOS.userName}</div>
                </Popup>
              </Marker>
              <MapCenterer center={activeSOS.location} />
            </>
          )}

          {fleet.map(amb => (
            <Marker 
              key={amb.id} 
              position={amb.location} 
              icon={ambulanceIcon}
            >
              <Popup>
                <div className="text-black">
                  <p className="font-bold">{amb.id}</p>
                  <p className="text-xs">{amb.driver}</p>
                </div>
              </Popup>
            </Marker>
          ))}

          {activeSOS && activeSOS.assignedAmbulanceId && (
            <Polyline 
              positions={[
                fleet.find(a => a.id === activeSOS.assignedAmbulanceId)!.location,
                activeSOS.location
              ]}
              pathOptions={{ 
                color: '#ef4444', 
                dashArray: '10, 10', 
                weight: 3,
                opacity: 0.6
              }}
            />
          )}
        </MapContainer>

        {/* Floating Stats */}
        <div className="absolute top-6 right-6 z-[1000] flex gap-4">
          <div className="bg-[#0f0f0f]/80 backdrop-blur-md border border-white/10 p-4 rounded-2xl shadow-2xl">
            <p className="text-[10px] text-white/40 uppercase font-bold mb-1">Active Units</p>
            <p className="text-2xl font-bold">{fleet.filter(a => a.status !== 'Available').length} / {fleet.length}</p>
          </div>
          <div className="bg-[#0f0f0f]/80 backdrop-blur-md border border-white/10 p-4 rounded-2xl shadow-2xl">
            <p className="text-[10px] text-white/40 uppercase font-bold mb-1">Avg Response</p>
            <p className="text-2xl font-bold">4.2m</p>
          </div>
        </div>
      </main>
    </div>
  );
};

export default AdminDashboard;
