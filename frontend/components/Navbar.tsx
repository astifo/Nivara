import {Waves, LogOut} from 'lucide-react'
import {logout} from '../store/useDisasterStore'

export function Navbar({role}:{role?:string}){
  return <header><div className="wrap bar">
    <strong><Waves/> Nivara</strong><span>Chennai, Tamil Nadu</span>
    <small className="drill">Training only</small>
    {role && <button type="button" onClick={logout}>{role.replace('_',' ')} <LogOut size={16}/></button>}
  </div></header>
}
