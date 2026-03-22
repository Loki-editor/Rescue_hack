import React, { useState, useEffect } from 'react';
import { MapContainer, TileLayer, Marker, useMap } from 'react-leaflet';
import L from 'leaflet';
import { useAppContext } from '../context/AppContext';
import { auth } from '../firebase';
import { 
  ShieldAlert, 
  MapPin, 
  Phone, 
  User, 
  Clock, 
  LogOut,
  ChevronRight,
  AlertTriangle,
  Ambulance as AmbulanceIcon,
  Navigation,
  X,
  Heart,
  Stethoscope,
  Info
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { useNavigate, useLocation } from 'react-router-dom';

const ambulanceIcon = L.divIcon({
  html: `<div class="bg-blue-500 w-5 h-5 rounded-full border-2 border-white shadow-lg shadow-blue-500/50 flex items-center justify-center">
          <div class="w-2 h-2 bg-white rounded-full animate-pulse"></div>
        </div>`,
  className: '',
  iconSize: [20, 20],
  iconAnchor: [10, 10]
});

const userIcon = L.divIcon({
  html: `<div class="bg-red-500 w-4 h-4 rounded-full border-2 border-white shadow-lg"></div>`,
  className: '',
  iconSize: [16, 16],
  iconAnchor: [8, 8]
});

const MapCenterer: React.FC<{ center: [number, number] }> = ({ center }) => {
  const map = useMap();
  useEffect(() => {
    map.setView(center, 15);
  }, [center, map]);
  return null;
};

const UserDashboard: React.FC = () => {
  const { activeSOS, triggerSOS, fleet, setRole, resetSOS, updateMedicalInfo, userProfile, updateUserProfile, isAuthReady, user, isGuest, dispatchAmbulance } = useAppContext();
  const navigate = useNavigate();
  const location = useLocation();
  const [isRequesting, setIsRequesting] = useState(false);
  const [userLocation] = useState<[number, number]>([40.7484, -73.9857]); // Empire State Building

  // Auto-trigger SOS if quick=true
  useEffect(() => {
    if (!activeSOS && location.search.includes('quick=true')) {
      handleSOS();
      // Clear the query param
      navigate('/user', { replace: true });
    }
  }, [activeSOS, location.search]);
  
  // UI States
  const [showMedicalModal, setShowMedicalModal] = useState(false);
  const [showHospitalsModal, setShowHospitalsModal] = useState(false);
  const [showProfileModal, setShowProfileModal] = useState(false);
  const [isEditingProfile, setIsEditingProfile] = useState(false);

  // Form States
  const [tempMedicalInfo, setTempMedicalInfo] = useState({
    bloodType: activeSOS?.medicalInfo?.bloodType || 'O+',
    allergies: activeSOS?.medicalInfo?.allergies || 'None',
    conditions: activeSOS?.medicalInfo?.conditions || 'None'
  });

  const [tempProfile, setTempProfile] = useState(userProfile);

  useEffect(() => {
    setTempProfile(userProfile);
  }, [userProfile]);

  const handleSOS = async () => {
    setIsRequesting(true);
    try {
      await triggerSOS(userLocation);
    } catch (error) {
      console.error('SOS failed:', error);
    } finally {
      setIsRequesting(false);
    }
  };

  const [isConfirmingCancel, setIsConfirmingCancel] = useState(false);

  const handleCancel = async () => {
    if (!isConfirmingCancel) {
      setIsConfirmingCancel(true);
      return;
    }
    
    try {
      await resetSOS();
      setIsConfirmingCancel(false);
      
      // Clear all session states to ensure redirect to main page
      localStorage.removeItem('rescue_link_guest');
      localStorage.removeItem('rescue_link_role');
      localStorage.removeItem('rescue_link_active_sos');
      
      if (user) {
        await auth.signOut();
      }
      
      setRole(null);
      navigate('/', { replace: true });
    } catch (error) {
      console.error('Cancel failed:', error);
    }
  };

  const handleLogout = async () => {
    await auth.signOut();
    localStorage.removeItem('rescue_link_guest');
    localStorage.removeItem('rescue_link_role');
    localStorage.removeItem('rescue_link_active_sos');
    setRole(null);
    navigate('/');
  };

  const handleSaveMedical = async (e: React.FormEvent) => {
    e.preventDefault();
    await updateMedicalInfo(tempMedicalInfo);
    setShowMedicalModal(false);
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    await updateUserProfile(tempProfile);
    setIsEditingProfile(false);
  };

  const assignedAmbulance = activeSOS?.assignedAmbulanceId 
    ? fleet.find(a => a.id === activeSOS.assignedAmbulanceId)
    : null;

  const handleCall911 = () => {
    // In a real app, we might show a custom modal first
    window.location.href = 'tel:911';
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 font-sans pb-24">
      {/* Header */}
      <header className="bg-white border-b border-slate-200 px-6 py-4 flex items-center justify-between sticky top-0 z-50">
        <div className="flex items-center gap-2">
          <div className="bg-red-500 p-1.5 rounded-lg">
            <ShieldAlert className="w-5 h-5 text-white" />
          </div>
          <h1 className="text-xl font-bold tracking-tight text-slate-800">RescueLink</h1>
        </div>
        <button onClick={handleLogout} className="text-slate-400 hover:text-slate-600 transition-colors">
          <LogOut className="w-5 h-5" />
        </button>
      </header>

      <main className="max-w-lg mx-auto p-6">
        <AnimatePresence mode="wait">
          {!activeSOS ? (
            <motion.div 
              key="sos-button"
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9 }}
              className="flex flex-col items-center justify-center py-20"
            >
              <div className="text-center mb-12">
                <h2 className="text-3xl font-extrabold text-slate-900 mb-2">Emergency?</h2>
                <p className="text-slate-500">Press the button below to request an ambulance immediately.</p>
              </div>

              <button
                onClick={handleSOS}
                disabled={isRequesting}
                className={`relative w-64 h-64 rounded-full flex flex-col items-center justify-center transition-all duration-500 shadow-2xl ${
                  isRequesting ? 'bg-slate-200 scale-95' : 'bg-red-500 hover:bg-red-600 active:scale-95'
                }`}
              >
                {isRequesting ? (
                  <div className="flex flex-col items-center">
                    <div className="w-12 h-12 border-4 border-slate-400 border-t-red-500 rounded-full animate-spin mb-4"></div>
                    <span className="text-slate-500 font-bold uppercase tracking-widest text-xs">Locating...</span>
                  </div>
                ) : (
                  <>
                    <div className="absolute inset-0 rounded-full bg-red-500 animate-ping opacity-20"></div>
                    <AlertTriangle className="w-16 h-16 text-white mb-2" />
                    <span className="text-white font-black text-2xl uppercase tracking-tighter">SOS</span>
                    <span className="text-white/80 font-bold text-[10px] uppercase tracking-widest mt-1">Send Ambulance</span>
                  </>
                )}
              </button>

              <div className="mt-12 grid grid-cols-2 gap-4 w-full">
                <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm">
                  <p className="text-[10px] uppercase font-bold text-slate-400 mb-1">Your Location</p>
                  <p className="text-sm font-semibold truncate">Empire State Building, NY</p>
                </div>
                <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm">
                  <p className="text-[10px] uppercase font-bold text-slate-400 mb-1">Nearby Units</p>
                  <p className="text-sm font-semibold">3 Available</p>
                </div>
              </div>
            </motion.div>
          ) : (
            <motion.div 
              key="tracker"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="space-y-6"
            >
              <div className="bg-white rounded-3xl border border-slate-200 overflow-hidden shadow-xl">
                <div className="p-4 bg-red-500 flex items-center justify-between text-white">
                  <div className="flex items-center gap-2">
                    <div className="w-2 h-2 bg-white rounded-full animate-pulse"></div>
                    <span className="text-xs font-bold uppercase tracking-wider">Emergency Active</span>
                  </div>
                  <span className="text-xs font-medium">ID: {activeSOS.id.slice(-6)}</span>
                </div>

                <div className="h-80 relative border-b border-slate-100">
                  <MapContainer 
                    center={userLocation} 
                    zoom={15} 
                    className="h-full w-full"
                    zoomControl={false}
                  >
                    <TileLayer
                      url="https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png"
                      attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                    />
                    <Marker position={userLocation} icon={userIcon} />
                    {assignedAmbulance && (
                      <>
                        <Marker position={assignedAmbulance.location} icon={ambulanceIcon} />
                        <MapCenterer center={userLocation} />
                      </>
                    )}
                  </MapContainer>
                  
                  <div className="absolute bottom-4 left-4 right-4 bg-white/95 backdrop-blur-md p-4 rounded-2xl border border-slate-200 shadow-xl flex items-center justify-between z-[500]">
                    <div className="flex items-center gap-3">
                      <div className="bg-blue-500 p-2.5 rounded-xl">
                        <Clock className="w-5 h-5 text-white" />
                      </div>
                      <div>
                        <p className="text-[10px] font-bold text-slate-400 uppercase leading-none mb-1.5">Estimated Arrival</p>
                        <p className="text-xl font-black text-slate-900 leading-none">
                          {assignedAmbulance ? `${assignedAmbulance.eta} Minutes` : 'Dispatching...'}
                        </p>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="p-6 space-y-6 bg-white">
                  {assignedAmbulance ? (
                    <div className="space-y-6">
                      <div className="flex items-center gap-4 p-4 bg-slate-50 rounded-2xl border border-slate-100">
                        <div className="w-14 h-14 bg-white rounded-2xl flex items-center justify-center shadow-sm border border-slate-200">
                          <AmbulanceIcon className="w-8 h-8 text-blue-500" />
                        </div>
                        <div className="flex-1">
                          <h3 className="font-bold text-lg leading-tight">{assignedAmbulance.driver}</h3>
                          <p className="text-slate-500 text-sm">Ambulance {assignedAmbulance.id} • {assignedAmbulance.plate}</p>
                        </div>
                        <a 
                          href={`tel:${assignedAmbulance.contact}`}
                          className="w-12 h-12 bg-green-500 rounded-full flex items-center justify-center shadow-lg shadow-green-500/30 active:scale-90 transition-transform"
                        >
                          <Phone className="w-5 h-5 text-white" />
                        </a>
                      </div>

                      <div className="bg-blue-50 p-4 rounded-2xl border border-blue-100 flex items-start gap-3">
                        <div className="bg-blue-500/10 p-2 rounded-lg mt-0.5">
                          <Navigation className="w-4 h-4 text-blue-500" />
                        </div>
                        <div>
                          <p className="text-sm font-bold text-blue-900">En Route to your location</p>
                          <p className="text-xs text-blue-700 mt-0.5">The driver is following the fastest route. Please stay where you are.</p>
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="py-8 text-center bg-slate-50 rounded-2xl border border-slate-100">
                      <div className="w-12 h-12 border-4 border-slate-200 border-t-red-500 rounded-full animate-spin mx-auto mb-4"></div>
                      <p className="font-bold text-slate-800">Dispatching nearest unit...</p>
                      <p className="text-sm text-slate-500 mt-1 px-6">We've received your SOS. Help is on the way.</p>
                      
                      {/* Demo Helper */}
                      <button 
                        onClick={() => {
                          const availableAmbulance = fleet.find(a => a.status === 'Available');
                          if (availableAmbulance && activeSOS) {
                            dispatchAmbulance(availableAmbulance.id, activeSOS.id);
                          } else {
                            console.warn('No available ambulances or active SOS found.');
                          }
                        }}
                        className="mt-4 text-[10px] text-slate-400 underline uppercase tracking-widest hover:text-blue-500"
                      >
                        Force Dispatch (Demo)
                      </button>
                    </div>
                  )}
                </div>
              </div>

              <div className="flex flex-col gap-3">
                <button 
                  onClick={() => setShowMedicalModal(true)}
                  className="w-full bg-white border border-slate-200 text-slate-600 font-bold py-4 rounded-2xl shadow-sm flex items-center justify-center gap-2"
                >
                  <User className="w-4 h-4" />
                  Update Medical Info
                </button>
                <button 
                  onClick={handleCall911}
                  className="w-full bg-red-50 text-red-600 font-bold py-3 rounded-2xl border border-red-100 flex items-center justify-center gap-2"
                >
                  <Phone className="w-4 h-4" />
                  Call 911 (Fallback)
                </button>
                <button 
                  onClick={handleCancel}
                  className={`w-full font-bold text-sm py-2 transition-colors ${isConfirmingCancel ? 'text-red-700 bg-red-100 rounded-xl' : 'text-red-500'}`}
                >
                  {isConfirmingCancel ? 'Confirm Cancellation' : 'Cancel SOS (Accidental)'}
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </main>      {/* Modals */}
      <AnimatePresence>
        {showMedicalModal && (
          <div className="fixed inset-0 z-[2000] flex items-end sm:items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowMedicalModal(false)}
              className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm"
            />
            <motion.div 
              initial={{ y: '100%' }}
              animate={{ y: 0 }}
              exit={{ y: '100%' }}
              className="relative w-full max-w-md bg-white rounded-t-3xl sm:rounded-3xl p-8 shadow-2xl"
            >
              <div className="flex items-center justify-between mb-6">
                <h3 className="text-xl font-bold">Medical Profile</h3>
                <button onClick={() => setShowMedicalModal(false)} className="p-2 hover:bg-slate-100 rounded-full">
                  <X className="w-5 h-5" />
                </button>
              </div>

              <form onSubmit={handleSaveMedical} className="space-y-4">
                <div>
                  <label className="block text-xs font-bold text-slate-400 uppercase mb-1">Blood Type</label>
                  <select 
                    value={tempMedicalInfo.bloodType}
                    onChange={e => setTempMedicalInfo({...tempMedicalInfo, bloodType: e.target.value})}
                    className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none"
                  >
                    {['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'].map(t => <option key={t} value={t}>{t}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-400 uppercase mb-1">Allergies</label>
                  <input 
                    type="text"
                    value={tempMedicalInfo.allergies}
                    onChange={e => setTempMedicalInfo({...tempMedicalInfo, allergies: e.target.value})}
                    className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none"
                    placeholder="e.g. Peanuts, Penicillin"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-400 uppercase mb-1">Chronic Conditions</label>
                  <textarea 
                    value={tempMedicalInfo.conditions}
                    onChange={e => setTempMedicalInfo({...tempMedicalInfo, conditions: e.target.value})}
                    className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none h-24"
                    placeholder="e.g. Diabetes, Asthma"
                  />
                </div>
                <button type="submit" className="w-full bg-blue-600 text-white font-bold py-4 rounded-2xl shadow-lg shadow-blue-600/20">
                  Save Changes
                </button>
              </form>
            </motion.div>
          </div>
        )}

        {showHospitalsModal && (
          <div className="fixed inset-0 z-[2000] flex items-end sm:items-center justify-center p-4">
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setShowHospitalsModal(false)} className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm" />
            <motion.div initial={{ y: '100%' }} animate={{ y: 0 }} exit={{ y: '100%' }} className="relative w-full max-w-md bg-white rounded-t-3xl sm:rounded-3xl p-8 shadow-2xl">
              <div className="flex items-center justify-between mb-6">
                <h3 className="text-xl font-bold">Nearby Hospitals</h3>
                <button onClick={() => setShowHospitalsModal(false)} className="p-2 hover:bg-slate-100 rounded-full">
                  <X className="w-5 h-5" />
                </button>
              </div>
              <div className="space-y-4">
                {[
                  { name: 'City General Hospital', dist: '0.8 miles', status: 'Open 24/7', phone: '+1 555-0199' },
                  { name: 'St. Marys Medical Center', dist: '1.2 miles', status: 'Open 24/7', phone: '+1 555-0299' },
                  { name: 'Grace Memorial', dist: '2.5 miles', status: 'Open 24/7', phone: '+1 555-0399' }
                ].map((h, i) => (
                  <div key={i} className="p-4 border border-slate-100 rounded-2xl flex items-center justify-between">
                    <div>
                      <p className="font-bold">{h.name}</p>
                      <p className="text-xs text-slate-500">{h.dist} • {h.status}</p>
                    </div>
                    <a 
                      href={`tel:${h.phone}`}
                      className="bg-green-500/10 p-2 rounded-lg hover:bg-green-500/20 transition-colors"
                    >
                      <Phone className="w-4 h-4 text-green-600" />
                    </a>
                  </div>
                ))}
              </div>
            </motion.div>
          </div>
        )}

        {showProfileModal && (
          <div className="fixed inset-0 z-[2000] flex items-end sm:items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }} 
              animate={{ opacity: 1 }} 
              exit={{ opacity: 0 }} 
              onClick={() => {
                setShowProfileModal(false);
                setIsEditingProfile(false);
              }} 
              className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm" 
            />
            <motion.div 
              initial={{ y: '100%' }} 
              animate={{ y: 0 }} 
              exit={{ y: '100%' }} 
              className="relative w-full max-w-md bg-white rounded-t-3xl sm:rounded-3xl p-8 shadow-2xl overflow-y-auto max-h-[90vh]"
            >
              <div className="flex items-center justify-between mb-6">
                <h3 className="text-xl font-bold">{isEditingProfile ? 'Edit Profile' : 'User Profile'}</h3>
                <div className="flex gap-2">
                  {!isEditingProfile && (
                    <button 
                      onClick={() => setIsEditingProfile(true)}
                      className="text-blue-600 text-sm font-bold px-3 py-1 hover:bg-blue-50 rounded-lg"
                    >
                      Edit
                    </button>
                  )}
                  <button 
                    onClick={() => {
                      setShowProfileModal(false);
                      setIsEditingProfile(false);
                    }} 
                    className="p-2 hover:bg-slate-100 rounded-full"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>
              </div>

              {isEditingProfile ? (
                <form onSubmit={handleSaveProfile} className="space-y-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-400 uppercase mb-1">Full Name</label>
                    <input 
                      type="text"
                      value={tempProfile.name}
                      onChange={e => setTempProfile({...tempProfile, name: e.target.value})}
                      className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-400 uppercase mb-1">Email</label>
                    <input 
                      type="email"
                      value={tempProfile.email}
                      onChange={e => setTempProfile({...tempProfile, email: e.target.value})}
                      className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-400 uppercase mb-1">Phone Number</label>
                    <input 
                      type="tel"
                      value={tempProfile.phone}
                      onChange={e => setTempProfile({...tempProfile, phone: e.target.value})}
                      className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-400 uppercase mb-1">Emergency Contact</label>
                    <input 
                      type="tel"
                      value={tempProfile.emergencyContact}
                      onChange={e => setTempProfile({...tempProfile, emergencyContact: e.target.value})}
                      className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-400 uppercase mb-1">Insurance ID</label>
                    <input 
                      type="text"
                      value={tempProfile.insuranceId}
                      onChange={e => setTempProfile({...tempProfile, insuranceId: e.target.value})}
                      className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none"
                    />
                  </div>
                  <div className="flex gap-3 pt-2">
                    <button 
                      type="button"
                      onClick={() => setIsEditingProfile(false)}
                      className="flex-1 bg-slate-100 text-slate-600 font-bold py-4 rounded-2xl"
                    >
                      Cancel
                    </button>
                    <button 
                      type="submit"
                      className="flex-1 bg-blue-600 text-white font-bold py-4 rounded-2xl shadow-lg shadow-blue-600/20"
                    >
                      Save
                    </button>
                  </div>
                </form>
              ) : (
                <div className="flex flex-col items-center py-4">
                  <div className="w-20 h-20 bg-slate-100 rounded-full flex items-center justify-center mb-4 border-4 border-white shadow-lg">
                    <User className="w-10 h-10 text-slate-400" />
                  </div>
                  <h4 className="text-lg font-bold">{userProfile.name}</h4>
                  <p className="text-sm text-slate-500 mb-6">{userProfile.email}</p>
                  
                  <div className="w-full space-y-2">
                    <div className="flex justify-between p-4 bg-slate-50 rounded-2xl border border-slate-100">
                      <div className="flex items-center gap-2">
                        <Phone className="w-4 h-4 text-slate-400" />
                        <span className="text-sm text-slate-500">Phone</span>
                      </div>
                      <span className="text-sm font-bold">{userProfile.phone}</span>
                    </div>
                    <div className="flex justify-between p-4 bg-slate-50 rounded-2xl border border-slate-100">
                      <div className="flex items-center gap-2">
                        <Phone className="w-4 h-4 text-red-400" />
                        <span className="text-sm text-slate-500">Emergency</span>
                      </div>
                      <span className="text-sm font-bold text-red-600">{userProfile.emergencyContact}</span>
                    </div>
                    <div className="flex justify-between p-4 bg-slate-50 rounded-2xl border border-slate-100">
                      <div className="flex items-center gap-2">
                        <ShieldAlert className="w-4 h-4 text-blue-400" />
                        <span className="text-sm text-slate-500">Insurance ID</span>
                      </div>
                      <span className="text-sm font-bold">{userProfile.insuranceId}</span>
                    </div>
                  </div>
                </div>
              )}
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Quick Actions Bar */}
      <div className="fixed bottom-0 left-0 right-0 bg-white border-t border-slate-200 px-6 py-3 flex justify-around items-center z-50">
        <button 
          onClick={() => {
            if (!activeSOS) handleSOS();
          }}
          className={`flex flex-col items-center gap-1 transition-colors ${activeSOS ? 'text-red-500' : 'text-slate-400 hover:text-red-500'}`}
        >
          <ShieldAlert className="w-6 h-6" />
          <span className="text-[10px] font-bold uppercase">SOS</span>
        </button>
        <button 
          onClick={() => setShowHospitalsModal(true)}
          className="flex flex-col items-center gap-1 text-slate-400 hover:text-blue-500 transition-colors"
        >
          <MapPin className="w-6 h-6" />
          <span className="text-[10px] font-bold uppercase">Hospitals</span>
        </button>
        <button 
          onClick={() => setShowProfileModal(true)}
          className="flex flex-col items-center gap-1 text-slate-400 hover:text-blue-500 transition-colors"
        >
          <User className="w-6 h-6" />
          <span className="text-[10px] font-bold uppercase">Profile</span>
        </button>
      </div>
    </div>
  );
};

export default UserDashboard;
