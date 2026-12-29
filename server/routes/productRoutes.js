import { Router } from 'express'
import {
  getProducts,
  getProductById,
  getProductBySlug,
  createProduct,
  updateProduct,
  deleteProduct,
} from '../controllers/productController.js'
import { protect, requireAdmin } from '../middleware/authMiddleware.js'

const router = Router()

// Public product routes (slug route must precede :id)
router.get('/', getProducts)
router.get('/slug/:slug', getProductBySlug)
router.get('/:id', getProductById)

// Admin-only product CRUD routes
router.post('/', protect, requireAdmin, createProduct)
router.put('/:id', protect, requireAdmin, updateProduct)
router.patch('/:id', protect, requireAdmin, updateProduct)
router.delete('/:id', protect, requireAdmin, deleteProduct)

export default router
