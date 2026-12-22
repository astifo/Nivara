import {useState} from 'react'
import directory from '../gcc.json'

const {sites,flood}=directory

export default function Planning(){
  const [zone,setZone]=useState('')
  const [term,search]=useState('')
  const [group,setGroup]=useState('')
  const [mode,select]=useState('Centres')
  const centres=mode==='Centres'
  const rows=(centres?sites:flood).filter(row=>
    (!zone || String(row.zone)===zone) &&
    (!('capacity' in row) || row.capacity>=Number(group)) &&
    (`${row.name} ${row.ward}`).toLowerCase().includes(term.trim().toLowerCase()))
  const source=`https://www.chennaicorporation.gov.in/gcc/pdf/${centres?'Relief_Center_details.pdf':'cdmp.pdf'}`
  return <section>
    <small>Greater Chennai Corporation · 2025</small>
    <h2>Chennai planning directory</h2>
    <p>Published capacity does not confirm opening or vacant places. Historical depths cannot establish current conditions or route safety.</p>
    <div className="grid">
      <label>Register<select aria-label="Register" value={mode} onChange={e=>select(e.target.value)}>
        <option>Centres</option><option>Monsoon inundation</option>
      </select></label>
      <label>Zone<select value={zone} onChange={e=>setZone(e.target.value)}>
        <option value="">All zones</option>
        {Array.from({length:15},(_,i)=>i+1).map(n=><option key={n}>{n}</option>)}
      </select></label>
      <label>Place or ward<input type="search" value={term} onChange={e=>search(e.target.value)}/></label>
      {centres && <label>Minimum listed capacity<input type="number" min="1" value={group} onChange={e=>setGroup(e.target.value)}/></label>}
    </div>
    <p role="status">{rows.length} records · <a href={source} target="_blank" rel="noreferrer">Original GCC document</a></p>
    {rows.map(row=><article key={row.id}>
      <b>{row.name}</b>
      <div>Zone {row.zone} · Ward {row.ward} · {'capacity' in row?`${row.capacity} listed places · Live availability unknown`:`${row.depth} recorded depth`}</div>
      <a href={`${source}#page=${row.page}`} target="_blank" rel="noreferrer">Source page {row.page}, entry {row.id}</a>
    </article>)}
  </section>
}
