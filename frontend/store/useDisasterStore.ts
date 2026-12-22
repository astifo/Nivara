import {create} from 'zustand'

export interface Incident {
  id:number; area:string; requestType:string; priority:string; description:string
  people:number; latitude:number; longitude:number; created:number
  closed:number|null; teamId:number|null; shelterId:number|null
}
export type Shelter = {id:number;name:string;capacity:number;occupancy:number}
export type Board = {
  role:string; incidents:Incident[]; shelters:Shelter[]
  teams:{id:number;name:string;skill:string}[]
  stock:{id:number;name:string;quantity:number}[]
  events:{id:number;actor:string;detail:string;created:number}[]
}
type State = {board?:Board;token:string;error:string;busy:boolean}
export const useDisasterStore = create<State>(()=>({token:'',error:'',busy:false}))
const set = useDisasterStore.setState
const state = useDisasterStore.getState

export function logout(){
  sessionStorage.removeItem('session')
  set({board:undefined,token:'',error:''})
}
export async function api<T>(path:string,body?:unknown):Promise<T>{
  const token=state().token
  const response=await fetch('/api/'+path,{
    method:body?'POST':'GET',cache:'no-store',signal:AbortSignal.timeout(8000),
    headers:{'Content-Type':'application/json',Authorization:'Bearer '+token},
    body:body?JSON.stringify(body):undefined
  })
  if(response.status===401 || (response.status===403 && path==='emergency/board')) logout()
  const data=await response.json()
  if(!response.ok) throw Error(data.error||'Request failed')
  return data
}
let latest=0
export async function refresh(){
  const token=state().token
  if(!token)return
  const version=++latest
  try{
    const board=await api<Board>('emergency/board')
    if(state().token===token && latest===version)set({board})
  }catch{
    if(state().token===token)set({error:'Refresh failed. Check connection before continuing.'})
  }
}
export async function submit(path:string,body:unknown,done:()=>void){
  if(state().busy)return
  set({busy:true,error:''})
  try{
    const result=await api<{token?:string}>('emergency/'+path,body)
    if(result.token){
      sessionStorage.setItem('session',result.token)
      set({token:result.token})
    }
    done()
    await refresh()
  }catch(error){
    await refresh()
    set({error:error instanceof Error?error.message:'Check connection and refresh before retrying.'})
  }finally{set({busy:false})}
}
