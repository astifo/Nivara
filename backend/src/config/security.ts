import dotenv from 'dotenv'
dotenv.config()

const jwtSecret = process.env.JWT_SECRET
if (!jwtSecret || Buffer.byteLength(jwtSecret.trim()) < 32) {
  throw new Error('Configure JWT_SECRET with at least 32 random bytes before starting the API.')
}

export const securityConfig = {
  port: process.env.PORT || 4000,
  nodeEnv: process.env.NODE_ENV || 'development',
  jwtSecret,
  corsOrigin: process.env.CORS_ORIGIN || 'http://localhost:3000',
  rateLimits: {
    windowMs: 15 * 60 * 1000, // 15 minutes
    maxRequests: 100, // max 100 requests per IP per window
    message: { error: 'Too many requests from this IP. Please try again after 15 minutes.' },
  },
}
