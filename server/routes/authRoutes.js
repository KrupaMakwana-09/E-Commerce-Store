import { Router } from 'express'
// Connect bcryptjs + jsonwebtoken + User model before deploying to production.

const router = Router()

router.post('/register', async (_req, res) => {
  res.status(501).json({ message: 'Connect User model + bcryptjs hashing before enabling registration.' })
})

router.post('/login', async (_req, res) => {
  res.status(501).json({ message: 'Connect User model + JWT signing before enabling authentication.' })
})

router.get('/me', async (_req, res) => {
  res.status(501).json({ message: 'Attach JWT verification middleware before enabling /me.' })
})

export default router
