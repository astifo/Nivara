'use client'

import React from 'react'
import { Package, Droplets, Utensils, HeartPulse, Layers } from 'lucide-react'

const RESOURCES = [
  {
    id: 1201,
    name: 'Drinking Water (Bottled)',
    category: 'Relief Goods',
    unit: 'Litres',
    distributed: 500,
    remaining: 2500,
    icon: Droplets,
    color: 'text-cyan-400 bg-cyan-500/10 border-cyan-500/20',
  },
  {
    id: 1202,
    name: 'Rice & Dry Rations',
    category: 'Food',
    unit: 'Kg',
    distributed: 300,
    remaining: 1700,
    icon: Utensils,
    color: 'text-amber-400 bg-amber-500/10 border-amber-500/20',
  },
  {
    id: 1203,
    name: 'First Aid Trauma Kits',
    category: 'Medical',
    unit: 'Kits',
    distributed: 40,
    remaining: 260,
    icon: HeartPulse,
    color: 'text-rose-400 bg-rose-500/10 border-rose-500/20',
  },
  {
    id: 1204,
    name: 'Thermal Blankets',
    category: 'Shelter Kit',
    unit: 'Pieces',
    distributed: 100,
    remaining: 900,
    icon: Layers,
    color: 'text-purple-400 bg-purple-500/10 border-purple-500/20',
  },
]

export const ResourceInventory: React.FC = () => {
  return (
    <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-5 shadow-xl backdrop-blur-sm">
      <div className="flex items-center space-x-3 pb-4 border-b border-slate-800">
        <div className="p-2.5 rounded-xl bg-purple-500/10 border border-purple-500/20 text-purple-400">
          <Package className="h-5 w-5" />
        </div>
        <div>
          <h3 className="text-base font-semibold text-white">Relief Logistics & Inventory Depots</h3>
          <p className="text-xs text-slate-400">Verified Pipeline: distribute_resource Procedure</p>
        </div>
      </div>

      <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        {RESOURCES.map((r) => {
          const Icon = r.icon
          const total = r.distributed + r.remaining
          const distributedPercent = Math.round((r.distributed / total) * 100)

          return (
            <div key={r.id} className="rounded-xl border border-slate-800 bg-slate-950/60 p-3.5">
              <div className="flex items-center justify-between">
                <div className={`p-2 rounded-lg border ${r.color}`}>
                  <Icon className="h-4 w-4" />
                </div>
                <span className="text-[10px] font-mono text-slate-400">#{r.id}</span>
              </div>

              <h4 className="mt-2.5 text-xs font-bold text-white line-clamp-1">{r.name}</h4>
              <p className="text-[11px] text-slate-400">{r.category}</p>

              <div className="mt-2.5 flex items-baseline justify-between">
                <span className="text-xs text-slate-400">Distributed:</span>
                <span className="text-xs font-mono font-bold text-white">
                  {r.distributed} {r.unit}
                </span>
              </div>

              <div className="mt-1 flex items-baseline justify-between">
                <span className="text-xs text-slate-400">In Reserve:</span>
                <span className="text-xs font-mono font-semibold text-emerald-400">
                  {r.remaining} {r.unit}
                </span>
              </div>

              {/* Progress */}
              <div className="mt-2 h-1.5 w-full rounded-full bg-slate-800 overflow-hidden">
                <div
                  className="h-full bg-purple-500 transition-all duration-500"
                  style={{ width: `${distributedPercent}%` }}
                />
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
