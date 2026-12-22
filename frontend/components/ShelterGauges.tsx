import type {Board} from '../store/useDisasterStore'
import {Movement} from './ResourceInventory'
export function ShelterGauges({board}:{board:Board}){
  return <section><h2>Shelter capacity</h2>{board.shelters.map(s=><article key={s.id}>
    <div className="line">{s.name}<b>{s.capacity-s.occupancy} free</b></div>
    <progress value={s.occupancy} max={s.capacity} aria-label={s.name}/>
    <aside>{s.occupancy} of {s.capacity} places used</aside>
    {board.role==='RELIEF_ADMIN' && <Movement path="occupancy" id={s.id}/>}
  </article>)}</section>
}
