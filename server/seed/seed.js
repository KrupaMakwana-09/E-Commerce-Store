import dotenv from 'dotenv'
import { connectDB, disconnectDB } from '../config/db.js'
import Product from '../models/Product.js'
import User from '../models/User.js'
import { SEED_PRODUCTS } from './seedData.js'

dotenv.config()

async function seedAdminUser() {
  const adminEmail = process.env.ADMIN_EMAIL?.trim().toLowerCase()
  const adminPassword = process.env.ADMIN_PASSWORD?.trim()
  const adminName = process.env.ADMIN_NAME?.trim() || 'Atelier Admin'
  const adminPhone = process.env.ADMIN_PHONE?.trim() || '+91 98000 00000'

  if (!adminEmail || !adminPassword || adminPassword.includes('replace_with_a_strong')) {
    console.log('Skipping admin seed — set ADMIN_EMAIL and ADMIN_PASSWORD in server/.env to enable.')
    return
  }

  const existing = await User.findOne({ email: adminEmail })
  if (existing) {
    console.log(`Admin account already exists (${adminEmail}). Skipping.`)
    return
  }

  const admin = new User({
    fullName: adminName,
    email: adminEmail,
    phone: adminPhone,
    role: 'admin',
    tokenVersion: 0,
  })
  await admin.setPassword(adminPassword)
  await admin.save()
  console.log(`Seeded admin account: ${adminEmail}`)
}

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

    await seedAdminUser()
  } catch (err) {
    console.error('Seed failed:', err.message)
    process.exitCode = 1
  } finally {
    await disconnectDB()
  }
}

runSeed()
