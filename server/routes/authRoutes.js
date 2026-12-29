import { Router } from 'express'
import {
  register,
  login,
  getMe,
  updateProfile,
  changePassword,
  logout,
  getAllUsers,
  forgotPassword,
  resetPassword,
  createAdmin,
} from '../controllers/authController.js'
import { protect, requireAdmin } from '../middleware/authMiddleware.js'

const router = Router()

// Public auth routes
router.post('/register', register)
router.post('/signup', register)
router.post('/login', login)
router.post('/forgot-password', forgotPassword)
router.post('/reset-password', resetPassword)

// Protected user profile & session routes
router.get('/me', protect, getMe)
router.put('/me', protect, updateProfile)
router.patch('/profile', protect, updateProfile)
router.put('/change-password', protect, changePassword)
router.post('/logout', protect, logout)

// Admin-only routes
router.get('/users', protect, requireAdmin, getAllUsers)
router.post('/admins', protect, requireAdmin, createAdmin)

export default router
