import {useEffect,useState} from 'react'
import {api} from '../store/useDisasterStore'
type Feed={reason?:string;checked?:number;latest?:string;unavailable:boolean;notices:{link:string;title:string;issued:string}[]}
const ist=(date:string|number)=>new Date(date).toLocaleString('en-IN',{timeZone:'Asia/Kolkata'})

export function Alerts(){
  const [feed,set]=useState<Feed>()
  useEffect(()=>{
    let active=true
    const load=()=>api<Feed>('emergency/alerts').then(f=>{if(active)set(f)})
      .catch(()=>{if(active)set({unavailable:true,notices:[]})})
    load()
    const timer=setInterval(load,60000)
    return ()=>{active=false;clearInterval(timer)}
  },[])
  return <section>
    <small>NDMA Sachet · public bulletins</small>
    <h2>Chennai alerts</h2>
    {!feed?<p>Checking NDMA…</p>:<>
      {feed.unavailable && <p role="alert">Feed unavailable ({feed.reason??'connection failed'}). Any listed notices are cached.</p>}
      {feed.checked && <aside>Checked {ist(feed.checked)} IST</aside>}
      {feed.latest && <aside>Latest national entry {ist(feed.latest)} IST</aside>}
      {!feed.unavailable && !feed.notices.length && <p>No headline explicitly mentions Chennai in this feed.</p>}
      {feed.notices.map(n=><article key={n.link}>
        <aside>{ist(n.issued)} IST</aside><a href={n.link} target="_blank" rel="noreferrer">{n.title}</a>
      </article>)}
    </>}
    <p>Headlines may miss regional warnings or include expired notices. Confirm current status with <a href="https://sachet.ndma.gov.in/" target="_blank" rel="noreferrer">NDMA Sachet</a>.</p>
  </section>
}
