'use client'

import React, { useState } from 'react'
import { MapPin, Navigation, Compass, Hospital, Home, ArrowRight } from 'lucide-react'
import { useDisasterStore } from '@/store/useDisasterStore'

const INCIDENTS = [
  {
    name: 'Tambaram Relief Zone',
    type: 'FLOOD',
    lat: 12.9249,
    lon: 80.1000,
    severity: 'HIGH',
    metrics: 'Water Level: 4.2m | Area: 35.5 sq km',
  },
  {
    name: 'Cuddalore Coastal Zone',
    type: 'CYCLONE',
    lat: 11.7480,
    lon: 79.7714,
    severity: 'CRITICAL',
    metrics: 'Wind Speed: 145 km/h | Category: 4',
  },
  {
    name: 'Chennai Central Zone',
    type: 'EARTHQUAKE DRILL',
    lat: 13.0827,
    lon: 80.2707,
    severity: 'MODERATE',
    metrics: 'Magnitude: 5.1 | Depth: 18 km',
  },
]

export const IncidentMapCard: React.FC = () => {
  const { activeCoordinates, setActiveCoordinates, calculateHaversineDistance, shelters } = useDisasterStore()
  const [selectedIncidentName, setSelectedIncidentName] = useState('Tambaram Relief Zone')

  const handleSelectIncident = (inc: typeof INCIDENTS[0]) => {
    setSelectedIncidentName(inc.name)
    setActiveCoordinates(inc.lat, inc.lon, inc.name)
  }

  // Calculate live distances to all shelters
  const routedShelters = shelters.map((s) => ({
    ...s,
    distanceKm: calculateHaversineDistance(activeCoordinates.lat, activeCoordinates.lon, s.latitude, s.longitude),
    availableBeds: s.capacity - s.occupancy,
  })).sort((a, b) => a.distanceKm - b.distanceKm)

  const nearestShelter = routedShelters[0]

  return (
    <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-5 shadow-xl backdrop-blur-sm">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between pb-4 border-b border-slate-800 gap-3">
        <div className="flex items-center space-x-3">
          <div className="p-2.5 rounded-xl bg-blue-500/10 border border-blue-500/20 text-blue-400">
            <Compass className="h-5 w-5 animate-spin-slow" />
          </div>
          <div>
            <h3 className="text-base font-semibold text-white">Geospatial Routing & Sector Dispatch</h3>
            <p className="text-xs text-slate-400">Haversine Great-Circle Geodesic Distance Engine (WGS84)</p>
          </div>
        </div>

        {/* Incident Switcher */}
        <div className="flex flex-wrap gap-1.5">
          {INCIDENTS.map((inc) => (
            <button
              key={inc.name}
              onClick={() => handleSelectIncident(inc)}
              className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-all ${
                selectedIncidentName === inc.name
                  ? 'bg-blue-600 text-white shadow-md shadow-blue-600/30'
                  : 'bg-slate-800/80 text-slate-300 hover:bg-slate-800'
              }`}
            >
              {inc.name}
            </button>
          ))}
        </div>
      </div>

      {/* Grid: Coordinates & Recommended Route */}
      <div className="mt-4 grid grid-cols-1 md:grid-cols-3 gap-4">
        {/* Active Incident Coordinates */}
        <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-4">
          <span className="text-xs font-semibold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
            <MapPin className="h-3.5 w-3.5 text-cyan-400" /> Active Sector Coordinates
          </span>
          <div className="mt-2 font-mono text-sm text-cyan-300">
            {activeCoordinates.lat.toFixed(4)}° N, {activeCoordinates.lon.toFixed(4)}° E
          </div>
          <p className="mt-1 text-xs text-slate-400">
            {INCIDENTS.find((i) => i.name === selectedIncidentName)?.metrics}
          </p>
          <div className="mt-3 inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 px-2 py-0.5 rounded">
            GPS FIX LOCK: ACCURATE
          </div>
        </div>

        {/* Nearest Recommended Shelter */}
        <div className="rounded-xl border border-blue-500/30 bg-blue-950/20 p-4 md:col-span-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-blue-400 flex items-center gap-1.5">
              <Navigation className="h-3.5 w-3.5 text-blue-400" /> Optimal Evacuation Route
            </span>
            <span className="text-xs font-bold text-blue-300 bg-blue-500/20 px-2 py-0.5 rounded-full">
              {nearestShelter.distanceKm} km away
            </span>
          </div>

          <div className="mt-2 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h4 className="text-sm font-bold text-white flex items-center gap-2">
                <Home className="h-4 w-4 text-cyan-400" /> {nearestShelter.name}
              </h4>
              <p className="text-xs text-slate-400 mt-0.5">
                Location: {nearestShelter.locationName} | Contact: {nearestShelter.contact}
              </p>
            </div>

            <div className="flex items-center gap-3">
              <div className="text-right">
                <div className="text-xs text-slate-400">Available Beds</div>
                <div className="text-sm font-mono font-bold text-emerald-400">
                  {nearestShelter.availableBeds} / {nearestShelter.capacity}
                </div>
              </div>
              <button className="flex items-center gap-1 text-xs font-semibold bg-cyan-600 hover:bg-cyan-500 text-white px-3 py-2 rounded-lg transition-colors shadow">
                Dispatch Convoy <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
