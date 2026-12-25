import sharp from 'sharp';

// Uploaded objects get unique, timestamped keys and are never
// overwritten, so browsers, Cloudflare and the Next image cache can
// keep them forever.
export const IMMUTABLE_CACHE_CONTROL = 'public, max-age=31536000, immutable';

// Longest edge stored in the bucket.
const MAX_DIMENSION = 2560;

// Downscale and recompress a camera-sized JPEG/PNG/WebP before it goes
// to Garage. GIFs are left alone so animations survive. Returns the
// original buffer if re-encoding would not make it smaller.
export async function optimizeImage(
  buffer: Buffer,
  contentType: string
): Promise<Buffer> {
  if (!['image/jpeg', 'image/png', 'image/webp'].includes(contentType)) {
    return buffer;
  }

  // rotate() bakes in the EXIF orientation, since metadata is stripped
  const pipeline = sharp(buffer).rotate().resize({
    width: MAX_DIMENSION,
    height: MAX_DIMENSION,
    fit: 'inside',
    withoutEnlargement: true,
  });

  const output =
    contentType === 'image/png'
      ? await pipeline.png({ compressionLevel: 9, palette: true }).toBuffer()
      : contentType === 'image/webp'
        ? await pipeline.webp({ quality: 82 }).toBuffer()
        : await pipeline.jpeg({ quality: 82, mozjpeg: true }).toBuffer();

  return output.length < buffer.length ? output : buffer;
}
