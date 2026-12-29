import jwt from 'jsonwebtoken'

const MIN_SECRET_LENGTH = 32

export function getJwtSecret() {
  const secret = process.env.JWT_SECRET?.trim()
  if (!secret || secret.includes('replace_with_a_strong_random_secret')) {
    const err = new Error(
      'JWT_SECRET is missing or still contains a placeholder value in server/.env.'
    )
    err.statusCode = 500
    throw err
  }
  if (secret.length < MIN_SECRET_LENGTH) {
    const err = new Error(`JWT_SECRET must be at least ${MIN_SECRET_LENGTH} characters long.`)
    err.statusCode = 500
    throw err
  }
  return secret
}

export function signToken(user) {
  const expiresIn = process.env.JWT_EXPIRES_IN?.trim() || '7d'
  return jwt.sign(
    {
      sub: user._id.toString(),
      role: user.role,
      tv: user.tokenVersion ?? 0,
    },
    getJwtSecret(),
    { algorithm: 'HS256', expiresIn }
  )
}

export function verifyToken(token) {
  return jwt.verify(token, getJwtSecret(), { algorithms: ['HS256'] })
}

export function extractBearerToken(req) {
  const header = req.headers.authorization || ''
  if (!header.startsWith('Bearer ')) return null
  const token = header.slice(7).trim()
  return token || null
}
