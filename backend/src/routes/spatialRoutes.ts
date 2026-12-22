import { Router } from 'express'
import { authenticateToken } from '../middleware/sessionAuth'
import { spatialRouteSchema, validateBody } from '../middleware/validatePayload'
import { nearby } from '../operations'

const router = Router()
router.post('/nearest-shelters', authenticateToken, validateBody(spatialRouteSchema),(req,res)=>{
  const {latitude,longitude,people,limit} = req.body
  res.json(nearby(latitude,longitude,people).slice(0,limit))
})
export default router
