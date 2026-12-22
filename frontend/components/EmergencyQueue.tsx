import {useState} from 'react'
import type {Board,Incident} from '../store/useDisasterStore'
import {Users} from 'lucide-react'
export function EmergencyQueue({board,selected,choose}:{board:Board;selected?:Incident;choose:(id:number)=>void}){
  const [query,search]=useState('')
  const items=board.incidents.filter(i=>[i.area,i.requestType,i.priority,`#${i.id}`,i.closed?'Resolved':i.teamId?'Assigned':'Pending']
    .join(' ').toLowerCase().includes(query.trim().toLowerCase()))
  return <section><h2>Incident queue</h2>
    <input type="search" placeholder="Find area, priority or status" aria-label="Search incidents" value={query} onChange={e=>search(e.target.value)}/>
    <div className="queue">{items.map(i=><button type="button" key={i.id} aria-pressed={selected?.id===i.id} onClick={()=>choose(i.id)}>
      <span><b>{i.area}</b><small className={i.priority}>{i.priority}</small></span>
      <span>#{i.id} · {i.requestType} · {i.closed?'Resolved':i.teamId?'Assigned':'Pending'} <span><Users size={14}/> {i.people}</span></span>
    </button>)}
    {!items.length && <p>No matching incidents.</p>}</div>
  </section>
}
