import dotenv from 'dotenv'
dotenv.config()

export const securityConfig = {
  port: process.env.PORT || 4000,
  nodeEnv: process.env.NODE_ENV || 'development',
  jwtSecret: process.env.JWT_SECRET || 'nivara_super_secure_emergency_key_2026',
  corsOrigin: process.env.CORS_ORIGIN || 'http://localhost:3000',
  rateLimits: {
    windowMs: 15 * 60 * 1000, // 15 minutes
    maxRequests: 100, // max 100 requests per IP per window
    message: { error: 'Too many requests from this IP. Please try again after 15 minutes.' },
  },
}
