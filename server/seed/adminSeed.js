import { slugifyText } from '../models/Product.js'

export async function seedProducts(ProductModel, seedProducts) {
  let inserted = 0
  for (const item of seedProducts) {
    const slug = slugifyText(item.name)

    await ProductModel.updateOne(
      { sku: item.sku, $or: [{ slug: { $exists: false } }, { slug: null }, { slug: '' }] },
      { $set: { slug } },
      { runValidators: true }
    )
    const result = await ProductModel.updateOne(
      { sku: item.sku },
      { $setOnInsert: { ...item, slug } },
      { upsert: true, runValidators: true }
    )
    inserted += result.upsertedCount || 0
  }
  return inserted
}

export async function seedAdminUser(UserModel, env = process.env) {
  const adminEmail = env.ADMIN_EMAIL?.trim().toLowerCase()
  const adminPassword = env.ADMIN_PASSWORD?.trim()
  const adminName = env.ADMIN_NAME?.trim() || 'Atelier Admin'
  const adminPhone = env.ADMIN_PHONE?.trim() || '+91 98000 00000'

  if (!adminEmail || !adminPassword || adminPassword.includes('replace_with_a_strong')) {
    console.log('Skipping admin seed — set ADMIN_EMAIL and ADMIN_PASSWORD in server/.env to enable.')
    return
  }

  const existing = await UserModel.findOne({ email: adminEmail })
  if (existing) {
    if (existing.role !== 'admin') {
      throw new Error(
        'The configured ADMIN_EMAIL already belongs to a customer. Choose a dedicated admin email; seeding will not change existing account roles or passwords.'
      )
    }
    console.log('Admin account already exists. Skipping.')
    return
  }

  if (adminPassword.length < 12) {
    throw new Error('ADMIN_PASSWORD must be at least 12 characters for a new admin account.')
  }
  if (Buffer.byteLength(adminPassword, 'utf8') > 72) {
    throw new Error('ADMIN_PASSWORD must not exceed 72 UTF-8 bytes.')
  }
  const admin = new UserModel({
    fullName: adminName,
    email: adminEmail,
    phone: adminPhone,
    role: 'admin',
    tokenVersion: 0,
  })
  await admin.setPassword(adminPassword)
  await admin.save()
  console.log('Seeded the configured admin account.')
}
