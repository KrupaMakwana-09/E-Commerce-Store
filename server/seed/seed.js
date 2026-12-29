import dotenv from 'dotenv'
import { connectDB, disconnectDB } from '../config/db.js'
import Product from '../models/Product.js'
import User from '../models/User.js'
import { SEED_PRODUCTS } from './seedData.js'
import { seedAdminUser, seedProducts } from './adminSeed.js'

dotenv.config()

async function runSeed() {
  try {
    await connectDB()

    const inserted = await seedProducts(Product, SEED_PRODUCTS)

    console.log(`Seed complete — Products inserted: ${inserted}; existing catalog data preserved, missing slugs backfilled.`)

    await seedAdminUser(User)
  } catch (err) {
    console.error('Seed failed:', err.message)
    process.exitCode = 1
  } finally {
    await disconnectDB()
  }
}

runSeed()
