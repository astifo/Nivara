import { Request, Response, NextFunction } from 'express'
import jwt from 'jsonwebtoken'
import { securityConfig } from '../config/security'

export interface AuthenticatedRequest extends Request {
  user?: {
    id: number
    username: string
    role: 'DISPATCHER' | 'FIRST_RESPONDER' | 'RELIEF_ADMIN' | 'AUDITOR'
  }
}

export function authenticateToken(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  const authHeader = req.headers['authorization']
  const token = authHeader && authHeader.startsWith('Bearer ') ? authHeader.split(' ')[1] : null

  if (!token) {
    return res.status(401).json({ error: 'Access Denied: Bearer Authorization token required.' })
  }

  try {
    const verified = jwt.verify(token, securityConfig.jwtSecret) as AuthenticatedRequest['user']
    req.user = verified
    next()
  } catch (err) {
    return res.status(403).json({ error: 'Invalid or expired authentication token.' })
  }
}

export function requireRole(allowedRoles: string[]) {
  return (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    if (!req.user || !allowedRoles.includes(req.user.role)) {
      return res.status(403).json({
        error: 'Forbidden: Insufficient privileges for requested operation.',
        requiredRoles: allowedRoles,
      })
    }
    next()
  }
}
