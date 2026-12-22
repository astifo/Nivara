'use client'
import {useState,useEffect} from 'react'
import {lazy,Suspense} from 'react'
import {Alerts} from '../components/Alerts'
import {Navbar} from '../components/Navbar'
import {EmergencyQueue} from '../components/EmergencyQueue'
import {IncidentMapCard,time} from '../components/IncidentMapCard'
import {ResourceInventory} from '../components/ResourceInventory'
import {ShelterGauges} from '../components/ShelterGauges'
import {refresh,submit,useDisasterStore} from '../store/useDisasterStore'
import {Plus,RefreshCw} from 'lucide-react'

const Planning=lazy(()=>import('../components/Planning'))

export default function HomePage(){
  const {board,busy,error}=useDisasterStore()
  const [id,choose]=useState(0)
  const [view,show]=useState('Dispatch')
  useEffect(()=>{
    sessionStorage.removeItem('session')
    refresh()
    const timer=setInterval(()=>{if(!document.hidden && useDisasterStore.getState().board)refresh()},5000)
    return ()=>clearInterval(timer)
  },[])
  const item=board?.incidents.find(i=>i.id===id)??board?.incidents[0]
  useEffect(()=>{if(!id && item)choose(item.id)},[id,item])
  const active=board?.incidents.filter(i=>!i.closed)??[]
  const assigned=active.filter(i=>i.teamId).length
  return <><Navbar role={board && `${board.username} · ${board.role}`}/><main className="wrap">
    {error && <div role="alert">{error} <button type="button" onClick={()=>{useDisasterStore.setState({error:''});refresh()}}>Dismiss & refresh</button></div>}
    {!board?<section className="login">
      <small>Chennai / Monsoon exercise</small><h1>Response desk</h1>
      <p>Coordinate simulated incidents, teams and shelter space. Use fictitious information only. This service cannot send emergency help.</p>
      <form onSubmit={e=>{
        e.preventDefault()
        submit('session',Object.fromEntries(new FormData(e.currentTarget)),()=>show('Dispatch'))
      }}><label>Username<input name="username" autoComplete="username" required/></label><label>Personal key<input required name="key" type="password" autoComplete="current-password"/></label>
      <label>Authenticator code<input name="code" autoComplete="one-time-code" inputMode="numeric" pattern="[0-9]{6}" required/></label>
      <button type="submit" className="primary" disabled={busy}>Sign in</button></form>
    </section>:<>
      <div className="line"><h1>Response desk</h1>
        <button type="button" aria-label="Refresh" onClick={()=>refresh()}><RefreshCw size={16}/></button>
        {board.role!=='AUDITOR' && <button type="button" className="primary" onClick={()=>show('New incident')}><Plus size={17}/>New incident</button>}
      </div>
      <div className="metrics">{Object.entries({'Pending':active.length-assigned,'Assigned':assigned,
        'Teams free':board.teams.length-assigned,'Places free':board.shelters.reduce((n,s)=>n+s.capacity-s.occupancy,0)
      }).map(([key,value])=><div key={key}>{key}<strong>{value}</strong></div>)}</div>
      <nav>{['Dispatch','Resources','Chennai','Alerts','Activity'].map(name=><button type="button" key={name} aria-pressed={view===name} onClick={()=>show(name)}>{name}</button>)}</nav>
      {view==='Dispatch' && <div className="grid"><EmergencyQueue board={board} selected={item} choose={choose}/>
        {item && <IncidentMapCard key={item.id} item={item} board={board}/>}</div>}
      {view==='Resources' && <div className="grid"><ShelterGauges board={board}/><ResourceInventory board={board}/>
        <section><h2>Response teams</h2>{board.teams.map(t=>{
          const job=active.find(i=>i.teamId===t.id)
          return <article key={t.id}>{t.name} · {t.skill}<aside>{job?`#${job.id} ${job.area}`:'Available'}</aside></article>
        })}</section></div>}
      {view==='Alerts' && <Alerts/>}
      {view==='Chennai' && <Suspense fallback={<p>Loading directory…</p>}><Planning/></Suspense>}
      {view==='Activity' && <section><h2>Latest 50 actions</h2>{board.events.map(e=><article key={e.id}>{e.detail}<aside>{time(e.created)} · {e.actor}</aside></article>)}</section>}
      {view==='New incident' && board.role!=='AUDITOR' && <section><h2>New incident</h2>
        <aside>Chennai drill only. Omit names, phone numbers and exact home addresses.</aside>
        <form onSubmit={e=>{
          e.preventDefault()
          const fields=Object.fromEntries(new FormData(e.currentTarget))
          submit('requests',{...fields,people:Number(fields.people),latitude:Number(fields.latitude),longitude:Number(fields.longitude)},()=>{choose(0);show('Dispatch')})
        }}>
          <div className="grid">
            <label>Area<input required minLength={2} maxLength={60} name="area" placeholder="Adyar"/></label>
            <label>People<input type="number" min="1" max="10000" name="people" required/></label>
            <label>Latitude<input type="number" name="latitude" placeholder="13.006" step="any" min="12.8" max="13.3" required/></label>
            <label>Longitude<input type="number" name="longitude" placeholder="80.257" step="any" min="80" max="80.35" required/></label>
            <label>Support<select name="requestType">{['RESCUE','MEDICAL','TRANSPORT','FOOD'].map(v=><option key={v}>{v}</option>)}</select></label>
            <label>Priority<select defaultValue="MEDIUM" name="priority">{['CRITICAL','HIGH','MEDIUM','LOW'].map(v=><option key={v}>{v}</option>)}</select></label>
          </div>
          <label>Situation<textarea name="description" minLength={3} maxLength={500} required/></label>
          <button type="submit" className="primary" disabled={busy}>Register incident</button>
        </form></section>}
    </>}
  </main></>
}
