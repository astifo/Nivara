import dotenv from 'dotenv'
dotenv.config({quiet:true})

export const securityConfig = {
  port: process.env.PORT || 4000,
  rateLimits: {
    windowMs: 15 * 60 * 1000, // 15 minutes
    maxRequests: 600, // max 600 requests per IP per window
    message: { error: 'Too many requests from this IP. Please try again after 15 minutes.' },
  },
}
