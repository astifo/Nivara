'use client'

import React, { useState } from 'react'
import { Navbar } from '@/components/Navbar'
import { IncidentMapCard } from '@/components/IncidentMapCard'
import { EmergencyQueue } from '@/components/EmergencyQueue'
import { ShelterGauges } from '@/components/ShelterGauges'
import { ResourceInventory } from '@/components/ResourceInventory'
import { useDisasterStore } from '@/store/useDisasterStore'
import { ShieldCheck, Activity, Users, PlusCircle, Sparkles, Send } from 'lucide-react'

export default function HomePage() {
  const { addEmergencyRequest, requests, shelters } = useDisasterStore()

  // New Request Form State
  const [showModal, setShowModal] = useState(false)
  const [victimName, setVictimName] = useState('')
  const [locationName, setLocationName] = useState('Tambaram Relief Zone')
  const [requestType, setRequestType] = useState<'RESCUE' | 'MEDICAL' | 'FOOD' | 'TRANSPORT'>('RESCUE')
  const [priority, setPriority] = useState<'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW'>('HIGH')

  const totalBeds = shelters.reduce((acc, s) => acc + s.capacity, 0)
  const totalOccupancy = shelters.reduce((acc, s) => acc + s.occupancy, 0)
  const availableBeds = totalBeds - totalOccupancy
  const resolvedCount = requests.filter((r) => r.status === 'RESOLVED').length

  const handleCreateRequest = (e: React.FormEvent) => {
    e.preventDefault()
    if (!victimName.trim()) return

    addEmergencyRequest({
      victimName,
      locationName,
      requestType,
      priority,
    })

    setVictimName('')
    setShowModal(false)
  }

  return (
    <div className="flex min-h-screen flex-col bg-slate-950 text-slate-100">
      <Navbar />

      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 space-y-6">
        {/* Top Hero / Metrics Banner */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 rounded-2xl border border-slate-800 bg-gradient-to-r from-slate-900 via-slate-900/90 to-blue-950/40 p-6 shadow-2xl">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full border border-cyan-500/20 bg-cyan-500/10 px-3 py-1 text-xs font-semibold text-cyan-400 mb-2">
              <Sparkles className="h-3.5 w-3.5" /> Next-Gen Disaster Incident Command
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white">
              Nivara Emergency Response Platform
            </h1>
            <p className="mt-1 text-sm text-slate-400 max-w-2xl">
              High-availability disaster relief coordination, backed by BCNF-normalized Oracle relational engine,
              autonomous PL/SQL triggers, and geo-spatial Haversine evacuation routing.
            </p>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={() => setShowModal(true)}
              className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-cyan-600 hover:from-blue-500 hover:to-cyan-500 text-white px-4 py-2.5 text-sm font-semibold shadow-lg shadow-blue-500/20 transition-all active:scale-95"
            >
              <PlusCircle className="h-4 w-4" /> Log Emergency Request
            </button>
          </div>
        </div>

        {/* Live KPI Metric Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="rounded-xl border border-slate-800 bg-slate-900/50 p-4">
            <span className="text-xs font-semibold uppercase text-slate-400">Total Requests Logged</span>
            <div className="mt-2 font-mono text-2xl font-bold text-white">{requests.length}</div>
            <p className="text-xs text-slate-500 mt-1">Autonomous Surrogate IDs</p>
          </div>

          <div className="rounded-xl border border-slate-800 bg-slate-900/50 p-4">
            <span className="text-xs font-semibold uppercase text-slate-400">Resolved Operations</span>
            <div className="mt-2 font-mono text-2xl font-bold text-emerald-400">{resolvedCount}</div>
            <p className="text-xs text-slate-500 mt-1">Triaged & Closed</p>
          </div>

          <div className="rounded-xl border border-slate-800 bg-slate-900/50 p-4">
            <span className="text-xs font-semibold uppercase text-slate-400">Available Shelter Beds</span>
            <div className="mt-2 font-mono text-2xl font-bold text-cyan-400">{availableBeds}</div>
            <p className="text-xs text-slate-500 mt-1">Across 2 Main Sectors</p>
          </div>

          <div className="rounded-xl border border-slate-800 bg-slate-900/50 p-4">
            <span className="text-xs font-semibold uppercase text-slate-400">Zero-Trust Privacy</span>
            <div className="mt-2 font-mono text-2xl font-bold text-purple-400">ENFORCED</div>
            <p className="text-xs text-slate-500 mt-1">PII Redaction Active</p>
          </div>
        </div>

        {/* Spatial Routing Section */}
        <IncidentMapCard />

        {/* Emergency Dispatch Queue */}
        <EmergencyQueue />

        {/* Shelters & Resources Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <ShelterGauges />
          <ResourceInventory />
        </div>
      </main>

      {/* Modal for adding emergency request */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4">
          <div className="w-full max-w-md rounded-2xl border border-slate-800 bg-slate-900 p-6 shadow-2xl">
            <h3 className="text-lg font-bold text-white flex items-center gap-2">
              <Activity className="h-5 w-5 text-cyan-400" /> New Emergency Incident Intake
            </h3>
            <p className="text-xs text-slate-400 mt-1">
              Trigger procedure: <code className="text-cyan-300">register_emergency_request</code>
            </p>

            <form onSubmit={handleCreateRequest} className="mt-4 space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">Victim Full Name</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Saravanan K"
                  value={victimName}
                  onChange={(e) => setVictimName(e.target.value)}
                  className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white placeholder-slate-500 outline-none focus:border-cyan-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">Request Type</label>
                  <select
                    value={requestType}
                    onChange={(e) => setRequestType(e.target.value as any)}
                    className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white outline-none cursor-pointer"
                  >
                    <option value="RESCUE">RESCUE</option>
                    <option value="MEDICAL">MEDICAL</option>
                    <option value="FOOD">FOOD</option>
                    <option value="TRANSPORT">TRANSPORT</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">Priority</label>
                  <select
                    value={priority}
                    onChange={(e) => setPriority(e.target.value as any)}
                    className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white outline-none cursor-pointer"
                  >
                    <option value="CRITICAL">CRITICAL</option>
                    <option value="HIGH">HIGH</option>
                    <option value="MEDIUM">MEDIUM</option>
                    <option value="LOW">LOW</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">Location Sector</label>
                <select
                  value={locationName}
                  onChange={(e) => setLocationName(e.target.value)}
                  className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white outline-none cursor-pointer"
                >
                  <option value="Tambaram Relief Zone">Tambaram Relief Zone</option>
                  <option value="Cuddalore Coastal Zone">Cuddalore Coastal Zone</option>
                  <option value="Chennai Central">Chennai Central</option>
                </select>
              </div>

              <div className="mt-6 flex items-center justify-end space-x-3 pt-4 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="rounded-lg px-4 py-2 text-xs font-semibold text-slate-400 hover:text-white"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white px-4 py-2 text-xs font-semibold shadow"
                >
                  <Send className="h-3.5 w-3.5" /> Submit to Oracle DB
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Footer */}
      <footer className="mt-auto border-t border-slate-800/80 bg-slate-950/80 py-6 text-center text-xs text-slate-400">
        <div className="mx-auto max-w-7xl px-4 flex flex-col sm:flex-row items-center justify-between gap-3">
          <p>© 2026 Nivara Disaster Response Platform. All Rights Reserved.</p>
          <p className="font-medium text-slate-300">
            Forged with ⚡ and 🤍 by Astifo (Rajesh).
          </p>
        </div>
      </footer>
    </div>
  )
}
