'use client'

import React from 'react'
import { Shield, AlertTriangle, Radio, Users, Database } from 'lucide-react'
import { useDisasterStore, UserRole } from '@/store/useDisasterStore'

export const Navbar: React.FC = () => {
  const { currentRole, setRole, requests } = useDisasterStore()
  const pendingCount = requests.filter((r) => r.status === 'PENDING').length
  const criticalCount = requests.filter((r) => r.priority === 'CRITICAL' && r.status !== 'RESOLVED').length

  const roles: { key: UserRole; label: string }[] = [
    { key: 'DISPATCHER', label: 'Emergency Dispatcher' },
    { key: 'FIRST_RESPONDER', label: 'Field Responder' },
    { key: 'RELIEF_ADMIN', label: 'Relief Logistics' },
    { key: 'AUDITOR', label: 'Security Auditor' },
  ]

  return (
    <header className="sticky top-0 z-50 w-full border-b border-slate-800 bg-slate-950/80 backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3 sm:px-6">
        {/* Brand */}
        <div className="flex items-center space-x-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-tr from-cyan-600 via-blue-600 to-indigo-600 shadow-lg shadow-cyan-500/20">
            <Shield className="h-6 w-6 text-white" />
          </div>
          <div>
            <div className="flex items-center space-x-2">
              <span className="text-xl font-bold tracking-tight text-white">NIVARA</span>
              <span className="rounded bg-cyan-500/10 px-1.5 py-0.5 text-xs font-semibold text-cyan-400 border border-cyan-500/20">
                PROD v1.0
              </span>
            </div>
            <p className="text-xs text-slate-400">Secure Disaster Coordination Platform</p>
          </div>
        </div>

        {/* Live Metrics */}
        <div className="hidden md:flex items-center space-x-6 text-xs">
          <div className="flex items-center space-x-2 rounded-full border border-slate-800 bg-slate-900/60 px-3 py-1">
            <span className="relative flex h-2 w-2">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75"></span>
              <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-500"></span>
            </span>
            <span className="font-mono text-slate-300">ORACLE 21c ONLINE</span>
          </div>

          <div className="flex items-center space-x-2 rounded-full border border-rose-500/20 bg-rose-500/10 px-3 py-1 text-rose-400">
            <AlertTriangle className="h-3.5 w-3.5" />
            <span className="font-medium">{criticalCount} Critical Incidents</span>
          </div>

          <div className="flex items-center space-x-2 rounded-full border border-amber-500/20 bg-amber-500/10 px-3 py-1 text-amber-400">
            <Radio className="h-3.5 w-3.5" />
            <span className="font-medium">{pendingCount} Pending Triage</span>
          </div>
        </div>

        {/* Role Switcher */}
        <div className="flex items-center space-x-3">
          <div className="flex items-center space-x-1.5 rounded-lg border border-slate-800 bg-slate-900 p-1">
            <Users className="ml-2 h-4 w-4 text-slate-400" />
            <select
              value={currentRole}
              onChange={(e) => setRole(e.target.value as UserRole)}
              className="bg-transparent text-xs font-medium text-slate-200 outline-none cursor-pointer pr-2 py-1"
            >
              {roles.map((r) => (
                <option key={r.key} value={r.key} className="bg-slate-900 text-slate-200">
                  {r.label}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>
    </header>
  )
}
