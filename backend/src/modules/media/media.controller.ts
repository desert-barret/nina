import {
  Controller,
  Post,
  Get,
  Param,
  Query,
  Res,
  UseGuards,
  UseInterceptors,
  UploadedFile,
  ParseIntPipe,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { memoryStorage } from 'multer';
import { Response } from 'express';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { MediaService } from './media.service';
import { FirebaseService } from '../firebase/firebase.service';
import { Logger } from '@nestjs/common';

const MAX_FILE_SIZE = 25 * 1024 * 1024; // 25 MB (WhatsApp limit)

const ALLOWED_MIME_TYPES = new Set([
  // Images
  'image/jpeg', 'image/jpg', 'image/png', 'image/gif', 'image/webp', 'image/heic',
  // Audio
  'audio/ogg', 'audio/oga', 'audio/mpeg', 'audio/mp3', 'audio/mp4', 'audio/x-m4a',
  'audio/webm', 'audio/wav', 'audio/x-wav', 'audio/flac',
  // Video
  'video/mp4', 'video/mpeg', 'video/webm', 'video/quicktime',
  // Documents
  'application/pdf',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/vnd.ms-excel',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
]);

@Controller('media')
export class MediaController {
  private readonly logger = new Logger(MediaController.name);

  constructor(
    private readonly mediaService: MediaService,
    private readonly firebase: FirebaseService,
  ) {}

  /**
   * Upload a file from the agent UI directly to Firebase Storage.
   * Files are never written to disk — only held in memory during the upload.
   *
   * POST /api/nina/media/upload?botId=X  (requires auth)
   * Returns: { firebaseUrl, fileName, mimeType, size }
   */
  @Post('upload')
  @UseGuards(JwtAuthGuard)
  @UseInterceptors(
    FileInterceptor('file', {
      storage: memoryStorage(),
      limits: { fileSize: MAX_FILE_SIZE },
    }),
  )
  async upload(
    @UploadedFile() file: Express.Multer.File,
    @Query('botId', ParseIntPipe) botId: number,
    @Res() res: Response,
  ) {
    if (!file) {
      return res.status(400).json({ error: 'No file received. Ensure multipart/form-data encoding.' });
    }

    const mimeType = file.mimetype;
    if (!ALLOWED_MIME_TYPES.has(mimeType.split(';')[0].trim().toLowerCase())) {
      return res.status(400).json({ error: `File type not allowed: ${mimeType}` });
    }

    this.logger.log(`Upload: ${file.originalname} (${mimeType}) ${file.size} bytes → Firebase nina/${botId}`);

    try {
      const storagePath = this.firebase.generatePath(botId, mimeType);
      const firebaseUrl = await this.firebase.uploadBuffer(file.buffer, storagePath, mimeType);

      this.logger.log(`Uploaded to Firebase: ${firebaseUrl}`);
      return res.json({
        firebaseUrl,
        fileName: file.originalname,
        mimeType,
        size: file.size,
      });
    } catch (err: any) {
      this.logger.error(`Firebase upload failed: ${err.message}`);
      return res.status(500).json({ error: 'Failed to upload file to storage' });
    }
  }

  /**
   * Proxy inbound media from Meta/YCloud to the browser.
   * Used as fallback for messages whose Firebase upload is still pending.
   * No auth — browser loads this directly from <img>, <audio>, <video> src.
   *
   * GET /api/nina/media/proxy/:mediaId?botId=X&provider=meta|ycloud
   */
  @Get('proxy/:mediaId')
  async proxy(
    @Param('mediaId') mediaId: string,
    @Query('botId', ParseIntPipe) botId: number,
    @Query('provider') provider: string,
    @Res() res: Response,
  ) {
    await this.mediaService.proxyMedia(mediaId, botId, provider, res);
  }
}
