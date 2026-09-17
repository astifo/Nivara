import { Router } from 'express'
import { EmergencyController } from '../controllers/emergencyController'
import { authenticateToken, requireRole } from '../middleware/jwtAuth'
import { validateBody, emergencyRequestSchema, assignTeamSchema } from '../middleware/validatePayload'

const router = Router()

// Public / First Responder / Dispatcher intake
router.post(
  '/requests',
  validateBody(emergencyRequestSchema),
  EmergencyController.registerEmergency
)

// Dispatcher-only assignment
router.post(
  '/assignments',
  authenticateToken,
  requireRole(['DISPATCHER', 'RELIEF_ADMIN']),
  validateBody(assignTeamSchema),
  EmergencyController.assignTeam
)

// View pending emergencies
router.get(
  '/pending',
  EmergencyController.getPendingEmergencies
)

export default router
