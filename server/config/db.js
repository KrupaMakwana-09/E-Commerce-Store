import mongoose from 'mongoose'

const READY_STATES = {
  0: 'disconnected',
  1: 'connected',
  2: 'connecting',
  3: 'disconnecting',
}

export function getDbStatus() {
  const readyState = mongoose.connection.readyState
  return {
    state: READY_STATES[readyState] || 'unknown',
    readyState,
    name: readyState === 1 ? mongoose.connection.name : null,
  }
}

export async function connectDB() {
  const uri = process.env.MONGODB_URI?.trim() || process.env.MONGO_URI?.trim()

  if (
    !uri ||
    !/^mongodb(?:\+srv)?:\/\//i.test(uri) ||
    /your_mongodb_connection_string|YOUR_USERNAME|YOUR_CLUSTER|<username>|<password>|<cluster>/i.test(uri)
  ) {
    throw new Error(
      'MONGODB_URI is missing, invalid, or still contains placeholder values. Copy server/.env.example to server/.env and set your MongoDB Atlas connection string.'
    )
  }

  mongoose.set('strictQuery', true)

  mongoose.connection.on('connected', () => {
    console.log(`MongoDB connected (database: ${mongoose.connection.name})`)
  })

  mongoose.connection.on('error', (err) => {
    console.error('MongoDB connection error:', err.message)
  })

  mongoose.connection.on('disconnected', () => {
    console.warn('MongoDB disconnected')
  })

  await mongoose.connect(uri, {
    serverSelectionTimeoutMS: 10000,
    socketTimeoutMS: 45000,
  })

  return mongoose.connection
}

export async function disconnectDB() {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.connection.close()
  }
}
