import dotenv from 'dotenv'
import { connectDB, disconnectDB } from '../config/db.js'
import Product from '../models/Product.js'
import { SEED_PRODUCTS } from './seedData.js'

dotenv.config()

async function runSeed() {
  try {
    await connectDB()

    let inserted = 0
    let updated = 0

    for (const item of SEED_PRODUCTS) {
      const existing = await Product.findOne({ sku: item.sku })
      if (existing) {
        await Product.updateOne({ sku: item.sku }, { $set: item })
        updated += 1
      } else {
        await Product.create(item)
        inserted += 1
      }
    }

    console.log(`Seed complete — Products inserted: ${inserted}, updated: ${updated}, total: ${SEED_PRODUCTS.length}`)
  } catch (err) {
    console.error('Seed failed:', err.message)
    process.exitCode = 1
  } finally {
    await disconnectDB()
  }
}

runSeed()
