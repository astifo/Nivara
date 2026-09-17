'use client'

import React from 'react'
import { Home, Users, Plus, Minus, BatteryCharging } from 'lucide-react'
import { useDisasterStore } from '@/store/useDisasterStore'

export const ShelterGauges: React.FC = () => {
  const { shelters, updateShelterOccupancy } = useDisasterStore()

  return (
    <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-5 shadow-xl backdrop-blur-sm">
      <div className="flex items-center space-x-3 pb-4 border-b border-slate-800">
        <div className="p-2.5 rounded-xl bg-cyan-500/10 border border-cyan-500/20 text-cyan-400">
          <Home className="h-5 w-5" />
        </div>
        <div>
          <h3 className="text-base font-semibold text-white">Shelter Capacity & Occupancy Matrix</h3>
          <p className="text-xs text-slate-400">Deterministic SQL Function: get_shelter_availability</p>
        </div>
      </div>

      <div className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-4">
        {shelters.map((s) => {
          const occupancyRate = Math.round((s.occupancy / s.capacity) * 100)
          const availableBeds = s.capacity - s.occupancy
          const isHighOccupancy = occupancyRate >= 80

          return (
            <div key={s.id} className="rounded-xl border border-slate-800 bg-slate-950/60 p-4">
              <div className="flex items-start justify-between">
                <div>
                  <h4 className="text-sm font-bold text-white">{s.name}</h4>
                  <p className="text-xs text-slate-400">{s.locationName}</p>
                </div>
                <span className={`text-xs font-bold px-2 py-0.5 rounded ${
                  isHighOccupancy 
                    ? 'bg-rose-500/20 text-rose-300 border border-rose-500/30' 
                    : 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                }`}>
                  {occupancyRate}% Full
                </span>
              </div>

              {/* Progress Bar */}
              <div className="mt-3">
                <div className="h-2 w-full rounded-full bg-slate-800 overflow-hidden">
                  <div
                    className={`h-full transition-all duration-500 ${
                      isHighOccupancy ? 'bg-gradient-to-r from-amber-500 to-rose-500' : 'bg-gradient-to-r from-blue-500 to-cyan-400'
                    }`}
                    style={{ width: `${occupancyRate}%` }}
                  />
                </div>
              </div>

              {/* Capacity Stats & Controls */}
              <div className="mt-3 flex items-center justify-between text-xs">
                <div className="text-slate-400">
                  Occupied: <span className="text-white font-mono font-bold">{s.occupancy}</span> / {s.capacity}
                </div>
                <div className="text-emerald-400 font-bold">
                  {availableBeds} Vacant Beds
                </div>
              </div>

              <div className="mt-3 pt-3 border-t border-slate-800/60 flex items-center justify-between">
                <span className="text-xs text-slate-400">Officer: {s.contact}</span>
                <div className="flex items-center space-x-1.5">
                  <button
                    onClick={() => updateShelterOccupancy(s.id, -10)}
                    className="p-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-300 transition"
                    title="Admit 10 fewer (Discharge)"
                  >
                    <Minus className="h-3.5 w-3.5" />
                  </button>
                  <button
                    onClick={() => updateShelterOccupancy(s.id, 10)}
                    className="p-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-300 transition"
                    title="Admit 10 more (Admit)"
                  >
                    <Plus className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
