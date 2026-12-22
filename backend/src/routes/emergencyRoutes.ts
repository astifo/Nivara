import { Router } from 'express'
import { timingSafeEqual } from 'node:crypto'
import jwt from 'jsonwebtoken'
import { securityConfig } from '../config/security'
import { authenticateToken, requireRole, AuthenticatedRequest } from '../middleware/jwtAuth'
import * as schema from '../middleware/validatePayload'
import * as controller from '../controllers/emergencyController'
import { board, db } from '../operations'

const router = Router()
const roles = ['RELIEF_ADMIN','DISPATCHER','AUDITOR'] as const
router.post('/session',(req,res)=>{
  const input = Buffer.from(typeof req.body?.key==='string'?req.body.key:'')
  const role = roles.find(name=>{
    const key = Buffer.from(process.env[name+'_KEY']||'')
    return key.length>=32 && key.length===input.length && timingSafeEqual(key,input)
  })
  if (!role) return res.status(401).json({error:'Invalid access key'})
  const token = jwt.sign({username:role,role},securityConfig.jwtSecret,{expiresIn:'2h'})
  res.json({token,role})
})
router.use(authenticateToken)
router.get('/board',(req:AuthenticatedRequest,res)=>res.json({...board(),role:req.user!.role}))
router.get('/pending',(_,res)=>res.json(db.prepare('SELECT * FROM incidents WHERE teamId IS NULL').all()))
router.use(requireRole(['DISPATCHER','RELIEF_ADMIN']))
router.post('/requests',schema.validateBody(schema.emergencyRequestSchema),controller.register)
router.post('/assignments',schema.validateBody(schema.assignTeamSchema),controller.assign)
router.post('/resolve',schema.validateBody(schema.closeSchema),controller.resolve)
router.use(requireRole(['RELIEF_ADMIN']))
router.post('/inventory',schema.validateBody(schema.movementSchema),controller.inventory)
router.post('/occupancy',schema.validateBody(schema.movementSchema),controller.occupancy)
export default router
