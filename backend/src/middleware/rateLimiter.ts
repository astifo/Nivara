import {rateLimit} from 'express-rate-limit'
import { securityConfig } from '../config/security'

export const apiRateLimiter = rateLimit({
  windowMs: securityConfig.rateLimits.windowMs,
  max: securityConfig.rateLimits.maxRequests,
  standardHeaders: true,
  legacyHeaders: false,
  message: securityConfig.rateLimits.message,
})
