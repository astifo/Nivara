import express from 'express'
import cors from 'cors'
import helmet from 'helmet'
import { securityConfig } from './config/security'
import { apiRateLimiter } from './middleware/rateLimiter'
import emergencyRoutes from './routes/emergencyRoutes'
import spatialRoutes from './routes/spatialRoutes'

const app = express()

// 1. Security Headers (Anti-XSS, Clickjacking, MIME sniffing protection)
app.use(helmet())

// 2. CORS configuration with whitelist
app.use(
  cors({
    origin: securityConfig.corsOrigin,
    methods: ['GET', 'POST', 'PUT', 'DELETE'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  })
)

// 3. Strict Payload Size Limiting (Protects against Buffer Overflow & Denial of Service)
app.use(express.json({ limit: '10kb' }))
app.use(express.urlencoded({ extended: true, limit: '10kb' }))

// 4. Rate Limiting Middleware
app.use('/api/', apiRateLimiter)

// 5. Health Check Endpoint
app.get('/health', (req, res) => {
  res.status(200).json({
    status: 'HEALTHY',
    service: 'Nivara Secure Disaster Gateway',
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
  })
})

// 6. Application Routes
app.use('/api/emergency', emergencyRoutes)
app.use('/api/spatial', spatialRoutes)

// 7. 404 Handler
app.use((req, res) => {
  res.status(404).json({ error: 'Endpoint not found' })
})

// 8. Global Error Handler
app.use((err: any, req: express.Request, res: express.Response, next: express.NextFunction) => {
  console.error('Unhandled Server Error:', err.message)
  res.status(500).json({ error: 'Internal Server Security Error' })
})

if (process.env.NODE_ENV !== 'test') {
  app.listen(securityConfig.port, () => {
    console.log(`[Nivara Core] Secure API listening on http://localhost:${securityConfig.port}`)
  })
}

export default app
