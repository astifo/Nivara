import {type Board,submit,useDisasterStore} from '../store/useDisasterStore'
export function ResourceInventory({board}:{board:Board}){
  return <section><h2>Supplies</h2>{board.stock.map(s=><article key={s.id}>
    <div className="line">{s.name}<b>{s.quantity}</b></div>
    {board.role==='RELIEF_ADMIN' && <Movement path="inventory" id={s.id}/>}
  </article>)}</section>
}
export function Movement({path,id}:{path:string;id:number}){
  const busy=useDisasterStore(s=>s.busy)
  return <details><summary>Adjust count</summary><form onSubmit={e=>{
    e.preventDefault()
    const form=e.currentTarget
    const fields=new FormData(form)
    submit(path,{id,delta:Number(fields.get('delta')),reason:fields.get('reason')},()=>{
      form.reset()
      const details=form.closest('details')
      if(details)details.open=false
    })
  }}>
    <label>Change (+ or −)<input type="number" required name="delta" min="-10000" max="10000"/></label>
    <label>Reason<input required name="reason" minLength={3} maxLength={100}/></label>
    <button type="submit" disabled={busy}>Save change</button>
  </form></details>
}
