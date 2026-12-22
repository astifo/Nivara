import { Response } from 'express'
import { AuthenticatedRequest } from '../middleware/sessionAuth'
import { atomic, db, record, Conflict } from '../operations'

function change(action:(body:AuthenticatedRequest['body'])=>string) {
  return (req:AuthenticatedRequest,res:Response)=>{
    const detail = atomic(()=>{
      const message = action(req.body)
      record(req.user!.username,message)
      return message
    })
    res.json({detail})
  }
}

export const register = change(b=>{
  const row = db.prepare(`INSERT INTO incidents(area,latitude,longitude,requestType,priority,people,description)
    VALUES(?,?,?,?,?,?,?)`).run(b.area,b.latitude,b.longitude,b.requestType,b.priority,b.people,b.description)
  return 'Registered #'+row.lastInsertRowid+' · '+b.area
})

export const assign = change(({requestId,teamId,shelterId})=>{
  const item = db.prepare('SELECT * FROM incidents WHERE id=? AND teamId IS NULL AND closed IS NULL').get(requestId)
  if (!item) throw new Conflict('Request no longer pending')
  const team = db.prepare(`SELECT name FROM teams WHERE id=? AND skill=? AND NOT EXISTS
    (SELECT 1 FROM incidents WHERE teamId=? AND closed IS NULL)`).get(teamId,item.requestType,teamId)
  if (!team) throw new Conflict('Team unavailable or skill mismatch')
  if (shelterId && !db.prepare(`UPDATE shelters SET occupancy=occupancy+?
    WHERE id=? AND capacity-occupancy>=?`).run(item.people,shelterId,item.people).changes)
    throw new Conflict('Insufficient shelter space')
  db.prepare('UPDATE incidents SET teamId=?, shelterId=? WHERE id=?').run(teamId,shelterId??null,requestId)
  return 'Assigned '+team.name+' to #'+requestId+(shelterId?' · '+item.people+' places at centre '+shelterId:'')
})

export const resolve = change(({requestId})=>{
  if (!db.prepare('UPDATE incidents SET closed=unixepoch() WHERE id=? AND closed IS NULL AND teamId IS NOT NULL')
    .run(requestId).changes) throw new Conflict('No active assignment')
  return 'Resolved #'+requestId+' and released team'
})

export const inventory = change(({id,delta,reason})=>{
  const item = db.prepare('UPDATE stock SET quantity=quantity+? WHERE id=? AND quantity+?>=0 RETURNING name')
    .get(delta,id,delta)
  if (!item) throw new Conflict('Insufficient stock or unknown item')
  return item.name+' '+(delta>0?'+':'')+delta+' · '+reason
})

export const occupancy = change(({id,delta,reason})=>{
  const site = db.prepare(`UPDATE shelters SET occupancy=occupancy+? WHERE id=?
    AND occupancy+? BETWEEN 0 AND capacity RETURNING name`).get(delta,id,delta)
  if (!site) throw new Conflict('Count outside shelter capacity')
  return site.name+' occupancy '+(delta>0?'+':'')+delta+' · '+reason
})
