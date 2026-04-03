import { ref } from 'vue'
import { initializeApp, getApps } from 'firebase/app'
import {
  getStorage,
  ref as storageRef,
  uploadBytesResumable,
  getDownloadURL,
} from 'firebase/storage'

const ALLOWED_TYPES = new Set([
  'image/jpeg', 'image/jpg', 'image/png', 'image/gif', 'image/webp', 'image/heic',
  'audio/ogg',  'audio/oga',  'audio/mpeg', 'audio/mp3', 'audio/mp4', 'audio/x-m4a',
  'audio/webm', 'audio/wav',  'audio/x-wav', 'audio/flac',
  'video/mp4',  'video/mpeg', 'video/webm',  'video/quicktime',
  'application/pdf',
])

const MAX_SIZE_BYTES = 25 * 1024 * 1024 // 25 MB

// ─── Initialize Firebase once ───────────────────────────────────────────────

function getFirebaseStorage() {
  if (!getApps().length) {
    initializeApp({
      apiKey:            import.meta.env.VITE_FIREBASE_API_KEY,
      authDomain:        import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
      projectId:         import.meta.env.VITE_FIREBASE_PROJECT_ID,
      storageBucket:     import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
      messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
      appId:             import.meta.env.VITE_FIREBASE_APP_ID,
    })
  }
  return getStorage()
}

const MONTH_NAMES = [
  'january', 'february', 'march',    'april',   'may',      'june',
  'july',    'august',   'september', 'october', 'november', 'december',
]

function currentMonthName(): string {
  return MONTH_NAMES[new Date().getMonth()]
}

// ─── Composable ──────────────────────────────────────────────────────────────

export function useFirebaseUpload() {
  const uploading = ref(false)
  const uploadProgress = ref(0)

  /**
   * Upload a File directly to Firebase Storage under nina/{botId}/{month}/
   * Returns the public download URL.
   *
   * @param file  - Browser File object
   * @param botId - ID of the bot that owns the file
   */
  async function uploadFile(file: File, botId: number): Promise<string> {
    // Validate type
    const mimeBase = file.type.split(';')[0].trim().toLowerCase()
    if (!ALLOWED_TYPES.has(mimeBase)) {
      throw new Error(`Tipo de archivo no permitido: ${file.type}`)
    }
    // Validate size
    if (file.size > MAX_SIZE_BYTES) {
      throw new Error(`El archivo supera el límite de 25 MB`)
    }

    const storage = getFirebaseStorage()
    const ext   = file.name.includes('.') ? `.${file.name.split('.').pop()}` : ''
    const month = currentMonthName()
    const path  = `nina/${botId}/${month}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}${ext}`
    const fileRef = storageRef(storage, path)

    uploading.value = true
    uploadProgress.value = 0

    try {
      const task = uploadBytesResumable(fileRef, file, { contentType: file.type })

      return await new Promise<string>((resolve, reject) => {
        task.on(
          'state_changed',
          (snapshot) => {
            uploadProgress.value = Math.round(
              (snapshot.bytesTransferred / snapshot.totalBytes) * 100,
            )
          },
          (err) => reject(err),
          async () => {
            try {
              const url = await getDownloadURL(task.snapshot.ref)
              resolve(url)
            } catch (e) {
              reject(e)
            }
          },
        )
      })
    } finally {
      uploading.value = false
    }
  }

  return { uploadFile, uploading, uploadProgress }
}
