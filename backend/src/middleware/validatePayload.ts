import { Request, Response, NextFunction } from 'express'
import { z, ZodError } from 'zod'

// Sanitizes raw input strings to prevent SQL injection and script execution
const sanitizedString = z
  .string()
  .trim()
  .refine((val) => !/(--|;|--|\/\*|\*\/|xp_|UNION|SELECT|DROP|INSERT)/i.test(val), {
    message: 'Input contains disallowed SQL metacharacters or command sequences.',
  })

export const emergencyRequestSchema = z.object({
  victimId: z.number().int().positive(),
  requestType: z.enum(['RESCUE', 'MEDICAL', 'FOOD', 'TRANSPORT']),
  priority: z.enum(['CRITICAL', 'HIGH', 'MEDIUM', 'LOW']),
  description: sanitizedString.max(500),
})

export const assignTeamSchema = z.object({
  requestId: z.number().int().positive(),
  teamId: z.number().int().positive(),
})

export const spatialRouteSchema = z.object({
  latitude: z.number().min(-90).max(90),
  longitude: z.number().min(-180).max(180),
  limit: z.number().int().min(1).max(20).optional().default(5),
})

export function validateBody(schema: z.ZodSchema) {
  return (req: Request, res: Response, next: NextFunction) => {
    try {
      req.body = schema.parse(req.body)
      next()
    } catch (err) {
      if (err instanceof ZodError) {
        return res.status(400).json({
          error: 'Validation failed: Invalid request payload structure.',
          details: err.issues.map((e) => ({
            field: e.path.join('.'),
            message: e.message,
          })),
        })
      }
      return res.status(400).json({ error: 'Malformed request payload.' })
    }
  }
}
