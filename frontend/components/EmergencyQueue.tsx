'use client'

import React, { useState } from 'react'
import { AlertCircle, Clock, UserCheck, ShieldAlert, CheckCircle2, Lock } from 'lucide-react'
import { useDisasterStore, Priority, RequestStatus } from '@/store/useDisasterStore'

export const EmergencyQueue: React.FC = () => {
  const { requests, assignTeamToRequest, updateRequestStatus, teams, currentRole } = useDisasterStore()
  const [filterPriority, setFilterPriority] = useState<string>('ALL')

  const isMaskedRole = currentRole === 'FIRST_RESPONDER' || currentRole === 'AUDITOR'

  const filteredRequests = requests.filter((r) => {
    if (filterPriority === 'ALL') return true
    return r.priority === filterPriority
  })

  const getPriorityBadge = (p: Priority) => {
    switch (p) {
      case 'CRITICAL':
        return 'bg-rose-500/10 text-rose-400 border-rose-500/20'
      case 'HIGH':
        return 'bg-orange-500/10 text-orange-400 border-orange-500/20'
      case 'MEDIUM':
        return 'bg-amber-500/10 text-amber-400 border-amber-500/20'
      case 'LOW':
        return 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'
    }
  }

  const getStatusBadge = (s: RequestStatus) => {
    switch (s) {
      case 'PENDING':
        return 'bg-amber-500/10 text-amber-400 border-amber-500/20'
      case 'ASSIGNED':
        return 'bg-blue-500/10 text-blue-400 border-blue-500/20'
      case 'IN_PROGRESS':
        return 'bg-cyan-500/10 text-cyan-400 border-cyan-500/20 animate-pulse'
      case 'RESOLVED':
        return 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'
    }
  }

  return (
    <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-5 shadow-xl backdrop-blur-sm">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between pb-4 border-b border-slate-800 gap-3">
        <div className="flex items-center space-x-3">
          <div className="p-2.5 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-400">
            <AlertCircle className="h-5 w-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-base font-semibold text-white">Live Emergency Dispatch Triage</h3>
              {isMaskedRole && (
                <span className="inline-flex items-center gap-1 rounded bg-purple-500/10 border border-purple-500/20 px-2 py-0.5 text-xs text-purple-400">
                  <Lock className="h-3 w-3" /> Zero-Trust Masking Active
                </span>
              )}
            </div>
            <p className="text-xs text-slate-400">Integrated Oracle DB Pipeline & Status Synchronizer</p>
          </div>
        </div>

        {/* Priority Filter */}
        <div className="flex items-center space-x-1.5 bg-slate-950 p-1 rounded-lg border border-slate-800">
          {['ALL', 'CRITICAL', 'HIGH', 'MEDIUM', 'LOW'].map((p) => (
            <button
              key={p}
              onClick={() => setFilterPriority(p)}
              className={`rounded px-2.5 py-1 text-xs font-semibold transition-all ${
                filterPriority === p
                  ? 'bg-slate-800 text-white shadow'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              {p}
            </button>
          ))}
        </div>
      </div>

      {/* Table */}
      <div className="mt-4 overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead>
            <tr className="border-b border-slate-800 text-slate-400">
              <th className="pb-3 font-semibold">ID</th>
              <th className="pb-3 font-semibold">Victim</th>
              <th className="pb-3 font-semibold">Sector</th>
              <th className="pb-3 font-semibold">Type</th>
              <th className="pb-3 font-semibold">Priority</th>
              <th className="pb-3 font-semibold">Status</th>
              <th className="pb-3 font-semibold">Assigned Unit</th>
              <th className="pb-3 font-semibold text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800/60">
            {filteredRequests.map((req) => (
              <tr key={req.id} className="hover:bg-slate-800/40 transition-colors">
                <td className="py-3.5 font-mono text-slate-400">#{req.id}</td>
                <td className="py-3.5 font-medium text-white">
                  {isMaskedRole
                    ? `${req.victimName.charAt(0)}*** [PII Protected]`
                    : req.victimName}
                </td>
                <td className="py-3.5 text-slate-300">{req.locationName}</td>
                <td className="py-3.5">
                  <span className="rounded bg-slate-800 px-2 py-0.5 text-xs text-slate-300 font-mono">
                    {req.requestType}
                  </span>
                </td>
                <td className="py-3.5">
                  <span className={`rounded border px-2 py-0.5 text-xs font-semibold ${getPriorityBadge(req.priority)}`}>
                    {req.priority}
                  </span>
                </td>
                <td className="py-3.5">
                  <span className={`rounded border px-2 py-0.5 text-xs font-semibold ${getStatusBadge(req.status)}`}>
                    {req.status}
                  </span>
                </td>
                <td className="py-3.5 text-slate-300">
                  {req.assignedTeam ? (
                    <span className="inline-flex items-center gap-1.5 text-cyan-400">
                      <UserCheck className="h-3.5 w-3.5" /> {req.assignedTeam}
                    </span>
                  ) : (
                    <span className="text-slate-500 italic">Unassigned</span>
                  )}
                </td>
                <td className="py-3.5 text-right">
                  {req.status === 'PENDING' ? (
                    <select
                      onChange={(e) => assignTeamToRequest(req.id, e.target.value)}
                      defaultValue=""
                      className="bg-slate-800 border border-slate-700 text-xs text-cyan-300 rounded px-2 py-1 outline-none cursor-pointer hover:bg-slate-700"
                    >
                      <option value="" disabled>Dispatch Unit...</option>
                      {teams.map((t) => (
                        <option key={t.id} value={t.name}>
                          {t.name} ({t.agency})
                        </option>
                      ))}
                    </select>
                  ) : req.status !== 'RESOLVED' ? (
                    <button
                      onClick={() => updateRequestStatus(req.id, 'RESOLVED')}
                      className="inline-flex items-center gap-1 rounded bg-emerald-600 hover:bg-emerald-500 text-white px-2.5 py-1 text-xs font-semibold transition-colors"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" /> Resolve
                    </button>
                  ) : (
                    <span className="text-emerald-400 text-xs font-medium">Completed</span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
