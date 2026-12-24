/* eslint-disable @typescript-eslint/no-explicit-any */
import { NextResponse } from 'next/server';
import { v2 as cloudinary } from 'cloudinary';
import { auth } from '@/lib/auth';
import { uploadMediaToBucket } from '@/lib/storage';

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
});

const MAX_FILE_SIZE = 50 * 1024 * 1024; // 50MB
const ALLOWED_TYPES = [
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/gif',
  'video/mp4',
  'video/quicktime',
  'video/webm',
];

export async function POST(req: Request) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const formData = await req.formData();
    const file = formData.get('file') as File | null;

    if (!file) {
      return NextResponse.json({ error: 'No file provided' }, { status: 400 });
    }
    if (file.size > MAX_FILE_SIZE) {
      return NextResponse.json(
        { error: 'File is too large (max 50MB)' },
        { status: 400 }
      );
    }
    if (!ALLOWED_TYPES.includes(file.type)) {
      return NextResponse.json(
        { error: 'Unsupported file type' },
        { status: 400 }
      );
    }

    // 1. If Cloudinary is configured, upload to Cloudinary
    if (process.env.CLOUDINARY_CLOUD_NAME && process.env.CLOUDINARY_API_KEY) {
      try {
        const isVideo = file.type.startsWith('video/');
        const arrayBuffer = await file.arrayBuffer();
        const buffer = Buffer.from(arrayBuffer);

        const uploaded = await new Promise<{ secure_url: string; public_id: string }>(
          (resolve, reject) => {
            const stream = cloudinary.uploader.upload_stream(
              {
                folder: 'task4cash/tasks',
                resource_type: isVideo ? 'video' : 'image',
                transformation: isVideo ? undefined : [{ width: 1200, height: 1200, crop: 'limit' }],
              },
              (error, result) => {
                if (error || !result) return reject(error);
                resolve({ secure_url: result.secure_url, public_id: result.public_id });
              }
            );
            stream.end(buffer);
          }
        );

        return NextResponse.json({
          url: uploaded.secure_url,
          publicId: uploaded.public_id,
        });
      } catch (cloudErr) {
        console.warn('Cloudinary upload error, using database bucket fallback:', cloudErr);
      }
    }

    // 2. Direct database bucket fallback
    const localUrl = await uploadMediaToBucket(file, undefined, session.user.id);
    return NextResponse.json({
      url: localUrl,
      publicId: localUrl,
    });
  } catch (err: any) {
    console.error('Upload error:', err);
    return NextResponse.json({ error: err?.message || 'Upload failed' }, { status: 500 });
  }
}