import { Router } from 'express'
import { uploadImages, deleteImage } from '../controllers/uploadController.js'
import { protect, requireAdmin } from '../middleware/authMiddleware.js'
import { uploadProductImages } from '../middleware/uploadMiddleware.js'

const router = Router()

router.post('/products', protect, requireAdmin, uploadProductImages, uploadImages)
router.delete('/products', protect, requireAdmin, deleteImage)

export default router
