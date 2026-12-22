import {create} from 'zustand'

export interface Incident {
  id:number; area:string; requestType:string; priority:string; description:string
  people:number; latitude:number; longitude:number; created:number
  closed:number|null; teamId:number|null; shelterId:number|null
}
export type Shelter = {id:number;name:string;capacity:number;occupancy:number}
export type Board = {
  role:string; username:string; incidents:Incident[]; shelters:Shelter[]
  teams:{id:number;name:string;skill:string}[]
  stock:{id:number;name:string;quantity:number}[]
  events:{id:number;actor:string;detail:string;created:number}[]
}
type State = {board?:Board;error:string;busy:boolean}
export const useDisasterStore = create<State>(()=>({error:'',busy:false}))
const set = useDisasterStore.setState
const state = useDisasterStore.getState

export function logout(){
  return submit('logout',{},()=>{latest++;set({board:undefined})})
}
export async function api<T>(path:string,body?:unknown):Promise<T>{
  const response=await fetch(`/api/${path}`,{
    method:body?'POST':'GET',cache:'no-store',signal:AbortSignal.timeout(8000),
    headers:{'Content-Type':'application/json','X-Nivara':'1'},
    body:body?JSON.stringify(body):undefined
  })
  if(response.status===401)set({board:undefined})
  const data=await response.json()
  if(!response.ok) throw Error(data.error||'Request failed')
  return data
}
let latest=0
export async function refresh(){

  const version=++latest
  try{
    const board=await api<Board>('emergency/board')
    if(latest===version)set({board})
  }catch{
    if(state().board && latest===version)set({error:'Refresh failed. Check connection before continuing.'})
  }
}
export async function submit(path:string,body:unknown,done:()=>void){
  if(state().busy)return
  set({busy:true,error:''})
  try{
    await api(`emergency/${path}`,body)
    done()
    if(path!=='logout')await refresh()
  }catch(error){
    if(state().board)await refresh()
    set({error:error instanceof Error?error.message:'Check connection and refresh before retrying.'})
  }finally{set({busy:false})}
}
