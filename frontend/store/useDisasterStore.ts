import { create } from 'zustand'

export type Priority = 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW'
export type RequestStatus = 'PENDING' | 'ASSIGNED' | 'IN_PROGRESS' | 'RESOLVED'
export type UserRole = 'DISPATCHER' | 'FIRST_RESPONDER' | 'RELIEF_ADMIN' | 'AUDITOR'

export interface EmergencyRequest {
  id: number
  victimName: string
  locationName: string
  requestType: 'RESCUE' | 'MEDICAL' | 'FOOD' | 'TRANSPORT'
  priority: Priority
  status: RequestStatus
  timestamp: string
  assignedTeam?: string
}

export interface Shelter {
  id: number
  name: string
  locationName: string
  latitude: number
  longitude: number
  capacity: number
  occupancy: number
  contact: string
}

export interface MedicalCamp {
  id: number
  name: string
  locationName: string
  latitude: number
  longitude: number
  incharge: string
  contact: string
}

export interface ResponseTeam {
  id: number
  name: string
  agency: string
  contact: string
  members: number
  status: 'AVAILABLE' | 'DEPLOYED' | 'STANDBY'
}

interface DisasterStore {
  currentRole: UserRole
  setRole: (role: UserRole) => void
  
  // Incidents & Coordinates
  selectedIncident: string
  activeCoordinates: { lat: number; lon: number }
  setActiveCoordinates: (lat: number, lon: number, name: string) => void
  
  // Emergency Requests
  requests: EmergencyRequest[]
  assignTeamToRequest: (requestId: number, teamName: string) => void
  updateRequestStatus: (requestId: number, status: RequestStatus) => void
  addEmergencyRequest: (req: Omit<EmergencyRequest, 'id' | 'status' | 'timestamp'>) => void

  // Shelters
  shelters: Shelter[]
  updateShelterOccupancy: (shelterId: number, delta: number) => void

  // Teams
  teams: ResponseTeam[]

  // Geo Spatial calculation helper
  calculateHaversineDistance: (lat1: number, lon1: number, lat2: number, lon2: number) => number
}

export const useDisasterStore = create<DisasterStore>((set, get) => ({
  currentRole: 'DISPATCHER',
  setRole: (role) => set({ currentRole: role }),

  selectedIncident: 'Tambaram Relief Zone (Flood)',
  activeCoordinates: { lat: 12.9249, lon: 80.1000 },
  setActiveCoordinates: (lat, lon, name) => set({ activeCoordinates: { lat, lon }, selectedIncident: name }),

  requests: [
    {
      id: 501,
      victimName: 'Arun Kumar',
      locationName: 'Tambaram Relief Zone',
      requestType: 'MEDICAL',
      priority: 'CRITICAL',
      status: 'IN_PROGRESS',
      timestamp: '10 mins ago',
      assignedTeam: 'Rapid Rescue Team A',
    },
    {
      id: 502,
      victimName: 'Meena Ravi',
      locationName: 'Tambaram Relief Zone',
      requestType: 'RESCUE',
      priority: 'HIGH',
      status: 'ASSIGNED',
      timestamp: '18 mins ago',
      assignedTeam: 'Coastal Relief Team',
    },
    {
      id: 503,
      victimName: 'Karthik S',
      locationName: 'Cuddalore Coastal Zone',
      requestType: 'FOOD',
      priority: 'MEDIUM',
      status: 'PENDING',
      timestamp: '25 mins ago',
    },
    {
      id: 504,
      victimName: 'Priya N',
      locationName: 'Cuddalore Coastal Zone',
      requestType: 'MEDICAL',
      priority: 'HIGH',
      status: 'PENDING',
      timestamp: '32 mins ago',
    },
    {
      id: 505,
      victimName: 'Rahul P',
      locationName: 'Chennai Central',
      requestType: 'TRANSPORT',
      priority: 'LOW',
      status: 'RESOLVED',
      timestamp: '1 hr ago',
      assignedTeam: 'Medical Response Team',
    },
  ],

  shelters: [
    {
      id: 1001,
      name: 'Tambaram Community Shelter',
      locationName: 'Tambaram Relief Zone',
      latitude: 12.9249,
      longitude: 80.1000,
      capacity: 300,
      occupancy: 120,
      contact: 'Relief Officer A',
    },
    {
      id: 1002,
      name: 'Cuddalore Relief Shelter',
      locationName: 'Cuddalore Coastal Zone',
      latitude: 11.7480,
      longitude: 79.7714,
      capacity: 500,
      occupancy: 260,
      contact: 'Relief Officer B',
    },
  ],

  teams: [
    {
      id: 601,
      name: 'Rapid Rescue Team A',
      agency: 'NDRF Tamil Nadu',
      contact: '9000099999',
      members: 8,
      status: 'DEPLOYED',
    },
    {
      id: 602,
      name: 'Coastal Relief Team',
      agency: 'State Disaster Force',
      contact: '9000022222',
      members: 12,
      status: 'DEPLOYED',
    },
    {
      id: 603,
      name: 'Medical Response Team',
      agency: 'Red Cross Chennai',
      contact: '9000033333',
      members: 6,
      status: 'AVAILABLE',
    },
  ],

  assignTeamToRequest: (requestId, teamName) =>
    set((state) => ({
      requests: state.requests.map((r) =>
        r.id === requestId
          ? { ...r, status: 'ASSIGNED', assignedTeam: teamName }
          : r
      ),
    })),

  updateRequestStatus: (requestId, status) =>
    set((state) => ({
      requests: state.requests.map((r) =>
        r.id === requestId ? { ...r, status } : r
      ),
    })),

  addEmergencyRequest: (newReq) =>
    set((state) => {
      const nextId = Math.max(...state.requests.map((r) => r.id), 505) + 1
      return {
        requests: [
          {
            ...newReq,
            id: nextId,
            status: 'PENDING',
            timestamp: 'Just now',
          },
          ...state.requests,
        ],
      }
    }),

  updateShelterOccupancy: (shelterId, delta) =>
    set((state) => ({
      shelters: state.shelters.map((s) =>
        s.id === shelterId
          ? { ...s, occupancy: Math.min(s.capacity, Math.max(0, s.occupancy + delta)) }
          : s
      ),
    })),

  calculateHaversineDistance: (lat1, lon1, lat2, lon2) => {
    const R = 6371 // Earth's radius in km
    const dLat = ((lat2 - lat1) * Math.PI) / 180
    const dLon = ((lon2 - lon1) * Math.PI) / 180
    const a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos((lat1 * Math.PI) / 180) *
        Math.cos((lat2 * Math.PI) / 180) *
        Math.sin(dLon / 2) *
        Math.sin(dLon / 2)
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))
    return Math.round(R * c * 10) / 10
  },
}))
