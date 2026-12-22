import {useState,useEffect} from 'react'
import {api,type Board,type Incident,type Shelter,submit,useDisasterStore} from '../store/useDisasterStore'
import {MapPin} from 'lucide-react'

type Nearby=Shelter & {distanceKm:number;availableBeds:number}
export function IncidentMapCard({item:i,board}:{item:Incident;board:Board}){
  const [sites,update]=useState<Nearby[]>()
  const [failed,fail]=useState(false)
  const busy=useDisasterStore(s=>s.busy)
  useEffect(()=>{
    let active=true
    const {latitude,longitude,people}=i
    api<Nearby[]>('spatial/nearest-shelters',{latitude,longitude,people})
      .then(list=>{if(active){update(list);fail(false)}})
      .catch(()=>{if(active)fail(true)})
    return ()=>{active=false}
  },[i])
  const teams=board.teams.filter(t=>t.skill===i.requestType && !board.incidents.some(x=>!x.closed && x.teamId===t.id))
  const canEdit=board.role!=='AUDITOR'
  return <section>
    <div className="line"><small>#{i.id} / {i.requestType}</small><small className={i.priority}>{i.priority}</small></div>
    <h2>{i.area}</h2><p>{i.description}</p>
    <aside><MapPin size={16}/> {i.latitude}° N · {i.longitude}° E</aside>
    <p>{i.people} people · {time(i.created)}</p>
    {i.teamId?<><h3>{i.closed?'Resolved':'Assigned'} · {board.teams.find(t=>t.id===i.teamId)?.name}</h3>
      {i.shelterId && <p>Centre · {board.shelters.find(s=>s.id===i.shelterId)?.name}</p>}
      {!i.closed && canEdit && <button type="button" className="primary" disabled={busy} onClick={()=>submit('resolve',{requestId:i.id},()=>{})}>Resolve & release team</button>}
    </>:<form onSubmit={e=>{
      e.preventDefault()
      const data=new FormData(e.currentTarget)
      submit('assignments',{requestId:i.id,teamId:Number(data.get('team')),shelterId:Number(data.get('site'))||undefined},()=>{})
    }}>
      <h3>Centres with room for {i.people}</h3>
      <aside>Straight-line distance only. Routes are unverified.</aside>
      <label className="choice"><input type="radio" name="site" defaultChecked value=""/> No shelter needed</label>
      {failed?<p>Centre lookup unavailable</p>:!sites?<p>Finding centres…</p>:!sites.length?<p>No centre fits this group.</p>:sites.map(s=>
        <label className="choice" key={s.id}><input type="radio" name="site" value={s.id}/>{s.name} · {s.distanceKm} km <b>{s.availableBeds} free</b></label>)}
      {canEdit && (teams.length?<><label>Available team<select name="team" required>{teams.map(t=><option value={t.id} key={t.id}>{t.name} · {t.skill}</option>)}</select></label>
        <button type="submit" className="primary" disabled={busy || failed || !sites}>Assign team</button></>:<p>All qualified teams are busy.</p>)}
    </form>}
  </section>
}
export function time(value:number){
  return `${new Date(value*1000).toLocaleString('en-IN',{timeZone:'Asia/Kolkata',day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'})} IST`
}
