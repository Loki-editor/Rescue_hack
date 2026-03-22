export type Role = 'user' | 'admin' | null;

export interface Ambulance {
  id: string;
  plate: string;
  driver: string;
  contact: string;
  status: 'Available' | 'Dispatched' | 'On Scene' | 'Returning';
  location: [number, number];
  eta?: number; // in minutes
}

export interface MedicalInfo {
  bloodType: string;
  allergies: string;
  conditions: string;
}

export interface UserProfile {
  name: string;
  email: string;
  phone: string;
  emergencyContact: string;
  insuranceId: string;
  medicalInfo?: MedicalInfo;
}

export interface SOSRequest {
  id: string;
  userId: string;
  userName: string;
  location: [number, number];
  timestamp: number;
  status: 'Pending' | 'Dispatched' | 'Resolved';
  assignedAmbulanceId?: string;
  medicalInfo?: MedicalInfo;
}

export interface AppState {
  role: Role;
  activeSOS: SOSRequest | null;
  fleet: Ambulance[];
}
