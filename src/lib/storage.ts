import { db } from "@/db";
import { sql } from "drizzle-orm";
import { v2 as cloudinary } from "cloudinary";

if (process.env.CLOUDINARY_CLOUD_NAME && process.env.CLOUDINARY_API_KEY) {
  cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET,
  });
}

export interface UploadedMediaResult {
  url: string;
  id: string;
  mimeType: string;
  fileName: string;
}

function parseBase64(dataUrl: string): { buffer: Buffer; mimeType: string; extension: string } {
  const matches = dataUrl.match(/^data:([A-Za-z-+\/0-9.]+);base64,(.+)$/);
  if (matches && matches.length === 3) {
    const mimeType = matches[1];
    const buffer = Buffer.from(matches[2], "base64");
    let extension = mimeType.split("/")[1]?.toLowerCase() || "jpg";
    if (extension === "jpeg") extension = "jpg";
    if (extension === "quicktime") extension = "mov";
    return { buffer, mimeType, extension };
  }
  return {
    buffer: Buffer.from(dataUrl, "base64"),
    mimeType: "image/jpeg",
    extension: "jpg",
  };
}

export async function uploadMediaToBucket(
  input: File | Blob | string,
  taskId?: string,
  userId?: string
): Promise<string> {
  if (typeof input === "string") {
    const trimmed = input.trim();
    if (trimmed.startsWith("http://") || trimmed.startsWith("https://") || trimmed.startsWith("/api/media/")) {
      return trimmed;
    }
  }

  let buffer: Buffer;
  let mimeType = "image/jpeg";
  let fileName = `upload_${Date.now()}.jpg`;
  let extension = "jpg";

  if (typeof input === "string" && input.startsWith("data:")) {
    const parsed = parseBase64(input);
    buffer = parsed.buffer;
    mimeType = parsed.mimeType;
    extension = parsed.extension;
    fileName = `task_media_${Date.now()}_${Math.random().toString(36).substring(2, 8)}.${extension}`;
  } else if (input instanceof File || input instanceof Blob) {
    const arrayBuffer = await input.arrayBuffer();
    buffer = Buffer.from(arrayBuffer);
    mimeType = input.type || "image/jpeg";
    if ("name" in input && typeof input.name === "string" && input.name) {
      fileName = input.name;
      const parts = fileName.split(".");
      if (parts.length > 1) {
        extension = parts.pop()?.toLowerCase() || "jpg";
      }
    } else {
      extension = mimeType.split("/")[1]?.toLowerCase() || "jpg";
      fileName = `task_media_${Date.now()}_${Math.random().toString(36).substring(2, 8)}.${extension}`;
    }
  } else if (typeof input === "string") {
    try {
      buffer = Buffer.from(input, "base64");
      fileName = `task_media_${Date.now()}_${Math.random().toString(36).substring(2, 8)}.jpg`;
    } catch {
      return input;
    }
  } else {
    return "";
  }

  // 1. Try Cloudinary if environment variables exist
  if (process.env.CLOUDINARY_CLOUD_NAME && process.env.CLOUDINARY_API_KEY) {
    try {
      const isVideo = mimeType.startsWith("video/");
      const uploaded = await new Promise<{ secure_url: string }>((resolve, reject) => {
        const stream = cloudinary.uploader.upload_stream(
          {
            folder: "task4cash/tasks",
            resource_type: isVideo ? "video" : "image",
            transformation: isVideo ? undefined : [{ width: 1200, height: 1200, crop: "limit" }],
          },
          (error, result) => {
            if (error || !result) return reject(error);
            resolve({ secure_url: result.secure_url });
          }
        );
        stream.end(buffer);
      });

      if (uploaded?.secure_url) {
        return uploaded.secure_url;
      }
    } catch (cloudErr) {
      console.warn("Cloudinary upload failed, falling back to database bucket:", cloudErr);
    }
  }

  // 2. Direct PostgreSQL Database Bucket (media_bucket table)
  const fileId = `med_${Date.now()}_${Math.random().toString(36).substring(2, 10)}.${extension}`;

  try {
    await db.execute(sql`
      INSERT INTO media_bucket (id, task_id, user_id, file_name, mime_type, file_size, data, created_at)
      VALUES (
        ${fileId}, 
        ${taskId ?? null}, 
        ${userId ?? null}, 
        ${fileName}, 
        ${mimeType}, 
        ${buffer.length}, 
        ${buffer}, 
        NOW()
      )
      ON CONFLICT (id) DO NOTHING;
    `);

    return `/api/media/${fileId}`;
  } catch (dbErr) {
    console.error("Database bucket insertion error:", dbErr);
    return "";
  }
}