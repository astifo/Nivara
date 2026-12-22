import {bulletins} from '../alerts'
import { Router } from 'express'
import { sessions, authenticateToken, requireRole, AuthenticatedRequest } from '../middleware/sessionAuth'
import * as schema from '../middleware/validatePayload'
import * as controller from '../controllers/emergencyController'
import { board, db } from '../operations'

const router = Router()
router.use(sessions)
router.use(authenticateToken)
router.get('/alerts',async(_,res)=>res.json(await bulletins()))
router.get('/board',(req:AuthenticatedRequest,res)=>res.json({...board(),...req.user}))
router.get('/pending',(_,res)=>res.json(db.prepare('SELECT * FROM incidents WHERE teamId IS NULL').all()))
router.use(requireRole(['DISPATCHER','RELIEF_ADMIN']))
router.post('/requests',schema.validateBody(schema.emergencyRequestSchema),controller.register)
router.post('/assignments',schema.validateBody(schema.assignTeamSchema),controller.assign)
router.post('/resolve',schema.validateBody(schema.closeSchema),controller.resolve)
router.use(requireRole(['RELIEF_ADMIN']))
router.post('/inventory',schema.validateBody(schema.movementSchema),controller.inventory)
router.post('/occupancy',schema.validateBody(schema.movementSchema),controller.occupancy)
export default router
