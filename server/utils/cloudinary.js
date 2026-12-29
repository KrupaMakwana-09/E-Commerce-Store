import { v2 as cloudinary } from 'cloudinary'

let customClient = null
let configured = false

export function setCloudinaryClient(client) {
  customClient = client
}

export function getCloudinaryClient() {
  if (customClient) return customClient

  const cloudName = process.env.CLOUDINARY_CLOUD_NAME?.trim()
  const apiKey = process.env.CLOUDINARY_API_KEY?.trim()
  const apiSecret = process.env.CLOUDINARY_API_SECRET?.trim()

  if (!cloudName || !apiKey || !apiSecret) {
    const err = new Error(
      'Cloudinary credentials (CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, CLOUDINARY_API_SECRET) are not configured in server/.env.'
    )
    err.statusCode = 500
    throw err
  }

  if (!configured) {
    cloudinary.config({
      cloud_name: cloudName,
      api_key: apiKey,
      api_secret: apiSecret,
      secure: true,
    })
    configured = true
  }

  return cloudinary
}

export async function uploadBufferToCloudinary(buffer, options = {}) {
  const client = getCloudinaryClient()
  const folder = options.folder || 'select-dresses/products'

  return new Promise((resolve, reject) => {
    const stream = client.uploader.upload_stream(
      {
        folder,
        resource_type: 'image',
        transformation: [{ quality: 'auto', fetch_format: 'auto' }],
      },
      (error, result) => {
        if (error) return reject(error)
        return resolve({
          url: result.secure_url,
          publicId: result.public_id,
          width: result.width,
          height: result.height,
          format: result.format,
        })
      }
    )
    stream.end(buffer)
  })
}

export async function deleteFromCloudinary(publicId) {
  const client = getCloudinaryClient()
  return client.uploader.destroy(publicId, { resource_type: 'image' })
}
