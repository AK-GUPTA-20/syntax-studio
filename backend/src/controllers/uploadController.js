import imagekit from '../config/imagekit.js';
import { ApiResponse } from '../utils/apiResponse.js';
import { validateUploadFile, sanitizeFolderPath } from '../utils/fileSecurity.js';
import { safeFetchRemoteImage } from '../utils/ssrfProtection.js';
import { logAuditEvent, AuditEventType } from '../services/auditLogger.js';

const HOURLY_UPLOAD_QUOTA = Math.max(10, parseInt(process.env.MAX_UPLOADS_PER_HOUR, 10) || 60);
const uploadQuotaTracker = {
  windowStart: Date.now(),
  count: 0,
};

function checkAndIncrementUploadQuota() {
  const now = Date.now();
  if (now - uploadQuotaTracker.windowStart >= 60 * 60 * 1000) {
    uploadQuotaTracker.windowStart = now;
    uploadQuotaTracker.count = 0;
  }
  if (uploadQuotaTracker.count >= HOURLY_UPLOAD_QUOTA) {
    return false;
  }
  uploadQuotaTracker.count += 1;
  return true;
}

export const uploadImage = async (req, res, next) => {
  try {
    const { file, fileName, folder = '/syntax-studio' } = req.body;

    if (!file) {
      return ApiResponse.error(res, 'File data (base64 string or verified URL) is required', null, 400);
    }

    if (!checkAndIncrementUploadQuota()) {
      return ApiResponse.error(res, 'Hourly studio upload quota exceeded. Try again later.', 'UPLOAD_QUOTA_EXCEEDED', 429);
    }

    if (!imagekit) {
      return ApiResponse.error(res, 'ImageKit service is not configured.', null, 503);
    }

    const cleanFolder = sanitizeFolderPath(folder);

    // 1. Check if file is a remote URL (SSRF Defense)
    let uploadPayload = file;
    let safeFileName = '';

    if (typeof file === 'string' && /^https?:\/\//i.test(file)) {
      let downloaded;
      try {
        downloaded = await safeFetchRemoteImage(file);
      } catch (err) {
        if (err.isSsrfBlocked) {
          await logAuditEvent({
            eventType: AuditEventType.SSRF_ATTEMPT_BLOCKED,
            actor: req.adminUser?.email || 'admin',
            ip: req.ip,
            userAgent: req.headers['user-agent'],
            status: 'BLOCKED',
            details: { url: err.blockedUrl || file, reason: err.message }
          });
        }
        return ApiResponse.error(res, `Image URL blocked: ${err.message}`, null, 400);
      }

      // Validate downloaded remote bytes with magic-byte inspector (prevents disguised HTML/SVG)
      const validation = validateUploadFile(downloaded.buffer, fileName || `remote_${Date.now()}.png`);
      if (!validation.isValid) {
        await logAuditEvent({
          eventType: AuditEventType.SECURITY_VIOLATION,
          actor: req.adminUser?.email || 'admin',
          ip: req.ip,
          userAgent: req.headers['user-agent'],
          status: 'BLOCKED',
          details: { reason: validation.error, source: 'remote-url-upload' }
        });
        return ApiResponse.error(res, validation.error, null, 400);
      }
      uploadPayload = downloaded.buffer;
      safeFileName = validation.cleanFileName;
    } else {
      // 2. Base64 Upload: Validate Magic Bytes & Content Type
      const validation = validateUploadFile(file, fileName);
      if (!validation.isValid) {
        await logAuditEvent({
          eventType: AuditEventType.SECURITY_VIOLATION,
          actor: req.adminUser?.email || 'admin',
          ip: req.ip,
          userAgent: req.headers['user-agent'],
          status: 'BLOCKED',
          details: { reason: validation.error, fileName: typeof fileName === 'string' ? fileName.slice(0, 80) : '' }
        });
        return ApiResponse.error(res, validation.error, null, 400);
      }
      safeFileName = validation.cleanFileName;
    }

    const uploadResponse = await imagekit.upload({
      file: uploadPayload,
      fileName: safeFileName,
      folder: cleanFolder,
      useUniqueFileName: true,
    });

    await logAuditEvent({
      eventType: AuditEventType.FILE_UPLOADED,
      actor: req.adminUser?.email || 'admin',
      ip: req.ip,
      userAgent: req.headers['user-agent'],
      status: 'SUCCESS',
      details: { fileId: uploadResponse.fileId, name: uploadResponse.name, size: uploadResponse.size }
    });

    return ApiResponse.success(res, 'Image uploaded to ImageKit successfully', {
      url: uploadResponse.url,
      thumbnailUrl: uploadResponse.thumbnailUrl || uploadResponse.url,
      fileId: uploadResponse.fileId,
      name: uploadResponse.name,
      size: uploadResponse.size,
    }, 201);
  } catch (error) {
    return next(error);
  }
};
