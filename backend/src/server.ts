import { securityConfig } from './config/security'
import { Conflict } from './operations'
import express from 'express'

import helmet from 'helmet'
import { apiRateLimiter } from './middleware/rateLimiter'
import emergencyRoutes from './routes/emergencyRoutes'
import spatialRoutes from './routes/spatialRoutes'

const app = express()

// 1. Security Headers (Anti-XSS, Clickjacking, MIME sniffing protection)
app.use(helmet())

// Require a same-origin, non-simple request for all session and state changes.
app.use('/api', (req,res,next)=>{
  if(req.method!=='GET' && (req.get('X-Nivara')!=='1' || !req.is('application/json') ||
    (req.get('Sec-Fetch-Site') && req.get('Sec-Fetch-Site')!=='same-origin'))){
    return res.status(403).json({error:'Same-origin JSON required'})
  }
  next()
})
// 3. Strict Payload Size Limiting (Protects against Buffer Overflow & Denial of Service)
app.use(express.json({ limit: '10kb' }))


// 4. Rate Limiting Middleware
app.use('/api/', apiRateLimiter, (_, res, next) => { res.set('Cache-Control','no-store'); next() })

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
  if (err instanceof Conflict) return res.status(409).json({error:err.message})
  if (err.status === 400 || err.status === 413) return res.status(err.status).json({error:'Invalid request body'})
  res.status(500).json({ error: 'Internal Server Security Error' })
})

if (process.env.NODE_ENV !== 'test') {
  app.listen(Number(securityConfig.port), '127.0.0.1', () => {
    console.log(`[Nivara Core] Secure API listening on http://localhost:${securityConfig.port}`)
  })
}

export default app
