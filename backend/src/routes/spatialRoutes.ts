import { Router, Request, Response } from 'express'
import { validateBody, spatialRouteSchema } from '../middleware/validatePayload'

const router = Router()

// Known shelter locations (matching Oracle DB seed records)
const SHELTERS = [
  { id: 1001, name: 'Tambaram Community Shelter', lat: 12.9249, lon: 80.1000, capacity: 300, occupancy: 120 },
  { id: 1002, name: 'Cuddalore Relief Shelter', lat: 11.7480, lon: 79.7714, capacity: 500, occupancy: 260 },
]

function calculateHaversineKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371 // Earth radius in km
  const dLat = ((lat2 - lat1) * Math.PI) / 180
  const dLon = ((lon2 - lon1) * Math.PI) / 180
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2)
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))
  return Math.round(R * c * 100) / 100
}

router.post('/nearest-shelters', validateBody(spatialRouteSchema), (req: Request, res: Response) => {
  const { latitude, longitude, limit = 5 } = req.body

  const rankedShelters = SHELTERS.map((s) => ({
    ...s,
    availableBeds: s.capacity - s.occupancy,
    distanceKm: calculateHaversineKm(latitude, longitude, s.lat, s.lon),
  }))
    .sort((a, b) => a.distanceKm - b.distanceKm)
    .slice(0, limit)

  return res.status(200).json({
    success: true,
    incidentCoordinates: { latitude, longitude },
    nearestShelters: rankedShelters,
  })
})

export default router
