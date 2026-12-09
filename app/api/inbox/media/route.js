import { requireApiUser } from '@/lib/auth';
import { zernioRequest, ZernioApiError } from '@/lib/zernio/client';
import { checkRateLimit, getClientIp } from '@/lib/security/rateLimit';

const IMAGE_TYPES = new Set(['image/jpeg', 'image/jpg', 'image/png', 'image/webp', 'image/gif']);
const VIDEO_TYPES = new Set(['video/mp4', 'video/quicktime', 'video/webm']);
const MAX_IMAGE_BYTES = 8 * 1024 * 1024;
const MAX_VIDEO_BYTES = 25 * 1024 * 1024;

function validateMediaMeta({ filename, contentType, size }) {
  const mime = String(contentType || '').toLowerCase().split(';')[0].trim();
  const isImage = IMAGE_TYPES.has(mime);
  const isVideo = VIDEO_TYPES.has(mime);

  if (!isImage && !isVideo) {
    return {
      error: 'Format tidak didukung. Pilih foto (JPG/PNG/WebP/GIF) atau video (MP4/MOV/WebM).'
    };
  }

  const bytes = Number(size) || 0;
  if (bytes <= 0) {
    return { error: 'Ukuran file media tidak valid.' };
  }
  if (isImage && bytes > MAX_IMAGE_BYTES) {
    return { error: 'Ukuran foto maksimal 8 MB untuk Instagram DM.' };
  }
  if (isVideo && bytes > MAX_VIDEO_BYTES) {
    return { error: 'Ukuran video maksimal 25 MB untuk Instagram DM.' };
  }

  const safeName = String(filename || (isVideo ? 'video.mp4' : 'image.jpg'))
    .replace(/[^a-zA-Z0-9._-]/g, '_')
    .slice(0, 120);

  return {
    mediaType: isVideo ? 'VIDEO' : 'IMAGE',
    contentType: mime === 'image/jpg' ? 'image/jpeg' : mime,
    filename: safeName,
    size: bytes
  };
}

export async function POST(request) {
  const { user, errorResponse } = await requireApiUser();
  if (errorResponse) return errorResponse;

  const rl = checkRateLimit(`media:${user.id}:${getClientIp(request)}`, { limit: 30, windowMs: 60_000 });
  if (!rl.allowed) {
    return Response.json({ error: 'Terlalu banyak upload media. Coba lagi sebentar.' }, { status: 429 });
  }

  const reqType = (request.headers.get('content-type') || '').toLowerCase();

  try {
    // Mode 1: Presign request from browser for direct R2 upload
    if (reqType.includes('application/json')) {
      const body = await request.json().catch(() => null);
      const checked = validateMediaMeta({
        filename: body?.filename,
        contentType: body?.contentType,
        size: body?.size
      });
      if (checked.error) {
        return Response.json({ error: checked.error }, { status: 400 });
      }

      const presign = await zernioRequest('/media/presign', {
        method: 'POST',
        body: {
          filename: checked.filename,
          contentType: checked.contentType,
          size: checked.size
        }
      });

      return Response.json({
        uploadUrl: presign.uploadUrl,
        publicUrl: presign.publicUrl,
        mediaType: checked.mediaType,
        contentType: checked.contentType
      });
    }

    // Mode 2: Multipart upload fallback (proxied cleanly to Zernio presigned storage without writing local disk)
    const formData = await request.formData();
    const file = formData.get('file');
    if (!file || typeof file.arrayBuffer !== 'function') {
      return Response.json({ error: 'File media wajib dilampirkan.' }, { status: 400 });
    }

    const checked = validateMediaMeta({
      filename: file.name,
      contentType: file.type,
      size: file.size
    });
    if (checked.error) {
      return Response.json({ error: checked.error }, { status: 400 });
    }

    const presign = await zernioRequest('/media/presign', {
      method: 'POST',
      body: {
        filename: checked.filename,
        contentType: checked.contentType,
        size: checked.size
      }
    });

    if (!presign?.uploadUrl || !presign?.publicUrl) {
      return Response.json({ error: 'Zernio tidak mengembalikan URL upload media.' }, { status: 502 });
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    const putRes = await fetch(presign.uploadUrl, {
      method: 'PUT',
      headers: {
        'Content-Type': checked.contentType
      },
      body: buffer
    });

    if (!putRes.ok) {
      return Response.json({ error: `Gagal mengunggah media ke storage (${putRes.status}).` }, { status: 502 });
    }

    return Response.json({
      publicUrl: presign.publicUrl,
      mediaType: checked.mediaType
    });
  } catch (err) {
    if (err instanceof ZernioApiError) {
      return Response.json({ error: err.message }, { status: err.status || 502 });
    }
    return Response.json({ error: err?.message || 'Gagal memproses upload media.' }, { status: 500 });
  }
}
