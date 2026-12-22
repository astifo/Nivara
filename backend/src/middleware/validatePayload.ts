import type { RequestHandler } from 'express'
import { z } from 'zod'

const id = z.int().positive()
const location = {
  latitude: z.number().min(12.8).max(13.3),
  longitude: z.number().min(80).max(80.35),
}
const people = z.int().min(1).max(10000)
export const emergencyRequestSchema = z.strictObject({
  ...location, people, area: z.string().trim().min(2).max(60),
  requestType: z.enum(['RESCUE','MEDICAL','FOOD','TRANSPORT']),
  priority: z.enum(['CRITICAL','HIGH','MEDIUM','LOW']),
  description: z.string().trim().min(3).max(500)
})
export const assignTeamSchema = z.strictObject({requestId:id,teamId:id,shelterId:id.optional()})
export const closeSchema = z.strictObject({requestId:id})
export const movementSchema = z.strictObject({
  id, delta:z.int().min(-10000).max(10000).refine(n=>n!==0),
  reason:z.string().trim().min(3).max(100)
})
export const spatialRouteSchema = z.strictObject({
  ...location, people:people.default(1), limit:z.int().min(1).max(20).default(5)
})

export function validateBody(schema:z.ZodType):RequestHandler {
  return (req,res,next)=>{
    const result = schema.safeParse(req.body)
    if (!result.success) {
      res.status(400).json({error:'Check field: '+(result.error.issues[0].path.join('.') || 'request')})
      return
    }
    req.body = result.data
    next()
  }
}
