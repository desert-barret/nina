import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as admin from 'firebase-admin';
import { Readable } from 'stream';

@Injectable()
export class FirebaseService implements OnModuleInit {
  private readonly logger = new Logger(FirebaseService.name);
  private bucket: any;
  private initialized = false;

  constructor(private readonly config: ConfigService) {}

  onModuleInit() {
    try {
      const storageBucket = this.config.get<string>('FIREBASE_STORAGE_BUCKET');
      if (!storageBucket) {
        this.logger.warn('FIREBASE_STORAGE_BUCKET not set — Firebase Storage disabled');
        return;
      }

      if (!admin.apps.length) {
        const serviceAccountBase64 = this.config.get<string>('FIREBASE_SERVICE_ACCOUNT_JSON');
        if (serviceAccountBase64) {
          const serviceAccount = JSON.parse(
            Buffer.from(serviceAccountBase64, 'base64').toString('utf-8'),
          );
          admin.initializeApp({
            credential: admin.credential.cert(serviceAccount),
            storageBucket,
          });
        } else {
          // Fallback: Application Default Credentials (works in GCP environments)
          admin.initializeApp({ storageBucket });
        }
      }

      this.bucket = admin.storage().bucket();
      this.initialized = true;
      this.logger.log(`Firebase Storage initialized → bucket: ${storageBucket}`);
    } catch (err: any) {
      this.logger.error(`Firebase Storage init failed: ${err.message}`);
    }
  }

  get isReady(): boolean {
    return this.initialized;
  }

  /**
   * Upload a Buffer to Firebase Storage and return the public URL.
   */
  async uploadBuffer(buffer: Buffer, storagePath: string, contentType: string): Promise<string> {
    if (!this.initialized) throw new Error('Firebase Storage is not initialized');

    const file = this.bucket.file(storagePath);
    await file.save(buffer, {
      metadata: { contentType },
      public: true,
      resumable: false,
    });

    return this.publicUrl(storagePath);
  }

  /**
   * Upload a Readable stream to Firebase Storage and return the public URL.
   */
  uploadStream(stream: Readable, storagePath: string, contentType: string): Promise<string> {
    if (!this.initialized) throw new Error('Firebase Storage is not initialized');

    return new Promise((resolve, reject) => {
      const file = this.bucket.file(storagePath);
      const writeStream = file.createWriteStream({
        metadata: { contentType },
        public: true,
        resumable: false,
      });
      stream.pipe(writeStream)
        .on('finish', () => resolve(this.publicUrl(storagePath)))
        .on('error', reject);
    });
  }

  /**
   * Generate a storage path under nina/{botId}/{monthName}/
   * e.g. generatePath(42, 'audio/ogg') → 'nina/42/march/1712345678-a3f9.ogg'
   *
   * @param botId   - Bot ID that owns the file
   * @param mimeType - MIME type used to derive the file extension
   */
  generatePath(botId: number, mimeType: string): string {
    const ext    = this.mimeToExt(mimeType);
    const month  = this.currentMonthName();
    const unique = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    return `nina/${botId}/${month}/${unique}${ext}`;
  }

  private currentMonthName(): string {
    const months = [
      'january', 'february', 'march',     'april',   'may',      'june',
      'july',    'august',   'september',  'october', 'november', 'december',
    ];
    return months[new Date().getMonth()];
  }

  /**
   * Returns true if the given URL is a GCS / Firebase Storage URL.
   */
  isStorageUrl(url: string): boolean {
    return (
      url.startsWith('https://storage.googleapis.com/') ||
      url.startsWith('https://firebasestorage.googleapis.com/')
    );
  }

  private publicUrl(storagePath: string): string {
    return `https://storage.googleapis.com/${this.bucket.name}/${storagePath}`;
  }

  private mimeToExt(mimeType: string): string {
    const base = (mimeType ?? '').split(';')[0].trim().toLowerCase();
    const map: Record<string, string> = {
      'image/jpeg': '.jpg', 'image/jpg': '.jpg', 'image/png': '.png',
      'image/gif': '.gif',  'image/webp': '.webp', 'image/heic': '.heic',
      'audio/ogg':  '.ogg', 'audio/oga': '.oga',  'audio/mpeg': '.mp3',
      'audio/mp3':  '.mp3', 'audio/mp4': '.m4a',  'audio/x-m4a': '.m4a',
      'audio/webm': '.webm','audio/wav': '.wav',   'audio/x-wav': '.wav',
      'audio/flac': '.flac',
      'video/mp4':  '.mp4', 'video/mpeg': '.mpeg', 'video/webm': '.webm',
      'video/quicktime': '.mov',
      'application/pdf': '.pdf',
    };
    return map[base] ?? '';
  }
}
