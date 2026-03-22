import React, { createContext, useContext, useState, useEffect } from 'react';
import { Role, SOSRequest, Ambulance, MedicalInfo, UserProfile } from '../types';
import { 
  db, 
  auth, 
  onAuthStateChanged, 
  onSnapshot, 
  collection, 
  doc, 
  setDoc, 
  updateDoc, 
  getDoc, 
  query, 
  where, 
  orderBy, 
  limit, 
  User,
  handleFirestoreError,
  OperationType
} from '../firebase';

interface AppContextType {
  role: Role;
  setRole: (role: Role) => void;
  user: User | null;
  activeSOS: SOSRequest | null;
  triggerSOS: (location: [number, number], medicalInfo?: MedicalInfo) => void;
  updateMedicalInfo: (info: MedicalInfo) => void;
  userProfile: UserProfile;
  updateUserProfile: (profile: UserProfile) => void;
  fleet: Ambulance[];
  dispatchAmbulance: (ambulanceId: string, sosId: string) => void;
  resetSOS: () => void;
  isAuthReady: boolean;
  isGuest: boolean;
  setIsGuest: (isGuest: boolean) => void;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

const DEFAULT_MEDICAL_INFO: MedicalInfo = {
  bloodType: 'O+',
  allergies: 'None',
  conditions: 'None',
};

const DEFAULT_USER_PROFILE: UserProfile = {
  name: 'Karthikeyan',
  email: 'duraikarthikeyan16@gmail.com',
  phone: '+1 555-9110',
  emergencyContact: '+1 555-0000',
  insuranceId: '#RL-99283',
};

const INITIAL_FLEET: Omit<Ambulance, 'id'>[] = [
  { plate: 'MED-101', driver: 'John Doe', contact: '+1 555-0101', status: 'Available', location: [40.7128, -74.0060] },
  { plate: 'MED-202', driver: 'Jane Smith', contact: '+1 555-0202', status: 'Available', location: [40.7306, -73.9352] },
  { plate: 'MED-303', driver: 'Mike Ross', contact: '+1 555-0303', status: 'Available', location: [40.7589, -73.9851] },
];

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [role, setRole] = useState<Role>(() => localStorage.getItem('rescue_link_role') as Role || null);
  const [user, setUser] = useState<User | null>(null);
  const [isAuthReady, setIsAuthReady] = useState(false);
  const [isGuest, setIsGuest] = useState(() => localStorage.getItem('rescue_link_guest') === 'true');
  const [activeSOS, setActiveSOS] = useState<SOSRequest | null>(null);
  const [fleet, setFleet] = useState<Ambulance[]>([]);
  const [medicalInfo, setMedicalInfo] = useState<MedicalInfo>(DEFAULT_MEDICAL_INFO);
  const [userProfile, setUserProfile] = useState<UserProfile>(DEFAULT_USER_PROFILE);

  // Auth Listener
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (u) => {
      setUser(u);
      setIsAuthReady(true);
      if (u) {
        // Determine role
        const isAdmin = u.email === 'duraikarthikeyan16@gmail.com';
        const newRole = isAdmin ? 'admin' : 'user';
        setRole(newRole);
        localStorage.setItem('rescue_link_role', newRole);

        if (u.isAnonymous) {
          setUserProfile({ ...DEFAULT_USER_PROFILE, name: 'Anonymous User', email: 'none' });
          return;
        }
        
        // Fetch user profile from Firestore
        const profileRef = doc(db, 'user_profiles', u.uid);
        getDoc(profileRef).then((snap) => {
          if (snap.exists()) {
            const data = snap.data() as UserProfile;
            setUserProfile(data);
            if (data.medicalInfo) setMedicalInfo(data.medicalInfo);
          } else {
            // Create default profile
            const newProfile = { ...DEFAULT_USER_PROFILE, email: u.email || '', name: u.displayName || 'User' };
            setDoc(profileRef, newProfile).catch(e => handleFirestoreError(e, OperationType.WRITE, 'user_profiles'));
          }
        });
      } else {
        // Only clear role if we are NOT in guest mode
        if (!localStorage.getItem('rescue_link_guest')) {
          setRole(null);
          localStorage.removeItem('rescue_link_role');
        }
        setActiveSOS(null);
      }
    });
    return () => unsubscribe();
  }, []);

  // Fleet Listener & Seeding
  useEffect(() => {
    console.log('Fleet listener starting...');
    const q = collection(db, 'ambulances');
    const unsubscribe = onSnapshot(q, (snap) => {
      console.log('Fleet snapshot received. Size:', snap.size);
      if (snap.empty) {
        console.log('Fleet empty, seeding...');
        // Seed fleet if empty for demo
        INITIAL_FLEET.forEach((ambData, index) => {
          const id = `AMB-0${index + 1}`;
          setDoc(doc(db, 'ambulances', id), ambData).catch((e) => {
            console.error('Fleet seeding failed for', id, e);
          });
        });
      }
      const ambulances: Ambulance[] = [];
      snap.forEach((doc) => {
        ambulances.push({ id: doc.id, ...doc.data() } as Ambulance);
      });
      setFleet(ambulances);
    }, (error) => {
      console.warn('Fleet listener error:', error);
    });

    return () => unsubscribe();
  }, [isAuthReady]);

  // SOS Listener
  useEffect(() => {
    let unsubscribe: () => void = () => {};

    if (user) {
      let q;
      if (role === 'admin') {
        q = query(collection(db, 'sos_requests'), where('status', 'in', ['Pending', 'Dispatched']), orderBy('timestamp', 'desc'), limit(1));
      } else {
        q = query(collection(db, 'sos_requests'), where('userId', '==', user.uid), where('status', 'in', ['Pending', 'Dispatched']), orderBy('timestamp', 'desc'), limit(1));
      }

      unsubscribe = onSnapshot(q, (snap) => {
        if (!snap.empty) {
          setActiveSOS({ id: snap.docs[0].id, ...snap.docs[0].data() } as SOSRequest);
        } else {
          setActiveSOS(null);
        }
      }, (error) => handleFirestoreError(error, OperationType.LIST, 'sos_requests'));
    } else if (isGuest) {
      const savedSosId = localStorage.getItem('rescue_link_active_sos');
      if (savedSosId) {
        unsubscribe = onSnapshot(doc(db, 'sos_requests', savedSosId), (snap) => {
          if (snap.exists()) {
            const data = snap.data() as SOSRequest;
            if (data.status === 'Resolved') {
              setActiveSOS(null);
              localStorage.removeItem('rescue_link_active_sos');
            } else {
              setActiveSOS({ id: snap.id, ...data });
            }
          } else {
            setActiveSOS(null);
            localStorage.removeItem('rescue_link_active_sos');
          }
        }, (error) => {
          // If guest SOS is not found or permission denied, clear it
          console.warn('Guest SOS listener error:', error);
          setActiveSOS(null);
          localStorage.removeItem('rescue_link_active_sos');
        });
      }
    }

    return () => unsubscribe();
  }, [isAuthReady, user, role, isGuest]);

  const triggerSOS = async (location: [number, number], info?: MedicalInfo) => {
    const sosId = `SOS-${Date.now()}`;
    const userId = user ? user.uid : 'guest';
    
    const newSOS: Omit<SOSRequest, 'id'> = {
      userId,
      userName: user ? userProfile.name : 'Guest User',
      location,
      timestamp: Date.now(),
      status: 'Pending',
      medicalInfo: info || medicalInfo,
    };

    try {
      await setDoc(doc(db, 'sos_requests', sosId), newSOS);
      setActiveSOS({ id: sosId, ...newSOS } as SOSRequest);
      if (!user) {
        setIsGuest(true);
        localStorage.setItem('rescue_link_guest', 'true');
        localStorage.setItem('rescue_link_active_sos', sosId);
      }
    } catch (e) {
      handleFirestoreError(e, OperationType.CREATE, 'sos_requests');
    }
  };

  const updateMedicalInfo = async (info: MedicalInfo) => {
    if (!user) return;
    setMedicalInfo(info);
    try {
      await updateDoc(doc(db, 'user_profiles', user.uid), { medicalInfo: info });
      if (activeSOS) {
        await updateDoc(doc(db, 'sos_requests', activeSOS.id), { medicalInfo: info });
      }
    } catch (e) {
      handleFirestoreError(e, OperationType.UPDATE, 'user_profiles');
    }
  };

  const updateUserProfile = async (profile: UserProfile) => {
    if (!user) return;
    setUserProfile(profile);
    try {
      await setDoc(doc(db, 'user_profiles', user.uid), profile);
    } catch (e) {
      handleFirestoreError(e, OperationType.WRITE, 'user_profiles');
    }
  };

  const dispatchAmbulance = async (ambulanceId: string, sosId: string) => {
    if (activeSOS?.status === 'Dispatched') return;
    
    console.log('Attempting dispatch:', { ambulanceId, sosId, role, userId: user?.uid });
    // Allow dispatch if admin OR if it's the user's own SOS (for demo auto-dispatch)
    const isOwner = activeSOS && (activeSOS.userId === (user?.uid || 'guest'));
    if (role !== 'admin' && !isOwner) {
      console.warn('Dispatch denied: Not admin and not owner');
      return;
    }

    try {
      // Optimistic update
      setActiveSOS(prev => prev ? { ...prev, status: 'Dispatched', assignedAmbulanceId: ambulanceId } : null);
      
      await updateDoc(doc(db, 'ambulances', ambulanceId), { 
        status: 'Dispatched', 
        eta: 4 
      });
      await updateDoc(doc(db, 'sos_requests', sosId), { 
        status: 'Dispatched', 
        assignedAmbulanceId: ambulanceId 
      });
    } catch (e) {
      handleFirestoreError(e, OperationType.UPDATE, 'multi');
    }
  };

  // Auto-dispatch simulation for demo (if no admin is active)
  useEffect(() => {
    if (!activeSOS || activeSOS.status !== 'Pending' || role === 'admin') {
      return;
    }

    console.log('Auto-dispatch interval started for SOS:', activeSOS.id);
    const interval = setInterval(() => {
      const availableAmbulance = fleet.find(a => a.status === 'Available');
      console.log('Auto-dispatch check:', { available: !!availableAmbulance, fleetSize: fleet.length });
      if (availableAmbulance) {
        dispatchAmbulance(availableAmbulance.id, activeSOS.id);
      }
    }, 2000);

    return () => clearInterval(interval);
  }, [activeSOS, fleet, role]);

  const resetSOS = async () => {
    if (!activeSOS) return;
    try {
      await updateDoc(doc(db, 'sos_requests', activeSOS.id), { status: 'Resolved' });
      if (activeSOS.assignedAmbulanceId) {
        await updateDoc(doc(db, 'ambulances', activeSOS.assignedAmbulanceId), { status: 'Available', eta: null });
      }
    } catch (e) {
      handleFirestoreError(e, OperationType.UPDATE, 'sos_requests');
    }
  };

  // Simulate ambulance movement when dispatched
  useEffect(() => {
    if (!activeSOS || activeSOS.status !== 'Dispatched' || !activeSOS.assignedAmbulanceId) return;
    
    // Only run simulation if admin OR if I am the owner of the SOS
    const isOwner = activeSOS.userId === (user?.uid || 'guest');
    if (role !== 'admin' && !isOwner) return;

    const interval = setInterval(async () => {
      const amb = fleet.find(a => a.id === activeSOS.assignedAmbulanceId);
      if (!amb) return;

      const [ambLat, ambLng] = amb.location;
      const [sosLat, sosLng] = activeSOS.location;
      
      const newLat = ambLat + (sosLat - ambLat) * 0.1;
      const newLng = ambLng + (sosLng - ambLng) * 0.1;
      
      const dist = Math.sqrt(Math.pow(sosLat - newLat, 2) + Math.pow(sosLng - newLng, 2));
      
      if (dist < 0.001) {
        clearInterval(interval);
        await updateDoc(doc(db, 'ambulances', amb.id), { status: 'On Scene', eta: 0, location: [sosLat, sosLng] });
      } else {
        await updateDoc(doc(db, 'ambulances', amb.id), { 
          location: [newLat, newLng],
          eta: Math.max(0, Math.ceil(dist * 100))
        });
      }
    }, 3000);

    return () => clearInterval(interval);
  }, [activeSOS, fleet, role]);

  return (
    <AppContext.Provider value={{ 
      role, 
      setRole, 
      user,
      activeSOS, 
      triggerSOS, 
      updateMedicalInfo, 
      userProfile, 
      updateUserProfile, 
      fleet, 
      dispatchAmbulance, 
      resetSOS,
      isAuthReady,
      isGuest,
      setIsGuest
    }}>
      {children}
    </AppContext.Provider>
  );
};

export const useAppContext = () => {
  const context = useContext(AppContext);
  if (!context) throw new Error('useAppContext must be used within AppProvider');
  return context;
};
