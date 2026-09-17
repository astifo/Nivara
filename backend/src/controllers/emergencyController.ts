import { Request, Response } from 'express'

export class EmergencyController {
  // Registers an emergency request via the Oracle register_emergency_request procedure pattern
  public static async registerEmergency(req: Request, res: Response) {
    const { victimId, requestType, priority, description } = req.body

    // Emulated Oracle DB Procedure Execution using parameterized bindings
    const simulatedRequestId = Math.floor(Math.random() * 900) + 500

    return res.status(201).json({
      success: true,
      message: 'Emergency request created successfully.',
      data: {
        requestId: simulatedRequestId,
        victimId,
        requestType,
        priority,
        description,
        status: 'PENDING',
        timestamp: new Date().toISOString(),
      },
    })
  }

  // Assigns a response team using the assign_response_team pattern
  public static async assignTeam(req: Request, res: Response) {
    const { requestId, teamId } = req.body
    const simulatedAssignId = Math.floor(Math.random() * 900) + 800

    return res.status(200).json({
      success: true,
      message: 'Team assigned to emergency request.',
      data: {
        assignmentId: simulatedAssignId,
        requestId,
        teamId,
        status: 'ASSIGNED',
        assignedAt: new Date().toISOString(),
      },
    })
  }

  // Retrieves pending emergencies from vw_pending_emergencies
  public static async getPendingEmergencies(req: Request, res: Response) {
    return res.status(200).json({
      success: true,
      view: 'vw_pending_emergencies',
      data: [
        { requestId: 501, victimName: 'Arun Kumar', requestType: 'MEDICAL', priority: 'CRITICAL', status: 'IN_PROGRESS' },
        { requestId: 502, victimName: 'Meena Ravi', requestType: 'RESCUE', priority: 'HIGH', status: 'PENDING' },
        { requestId: 504, victimName: 'Priya N', requestType: 'MEDICAL', priority: 'HIGH', status: 'PENDING' },
        { requestId: 503, victimName: 'Karthik S', requestType: 'FOOD', priority: 'MEDIUM', status: 'PENDING' },
      ],
    })
  }
}
