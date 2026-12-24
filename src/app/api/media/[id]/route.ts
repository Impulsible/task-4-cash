import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { sql } from "drizzle-orm";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;

    if (!id) {
      return new NextResponse("Media ID is required", { status: 400 });
    }

    // Attempt to locate media record if stored as raw data/blob
    const result = await db.execute(
      sql`SELECT * FROM task_media WHERE id = ${id} LIMIT 1`
    );

    const rows = (
      Array.isArray(result)
        ? result
        : (result as { rows?: unknown[] })?.rows || []
    ) as Array<{
      data?: string;
      content_type?: string;
      mime_type?: string;
      url?: string;
    }>;

    if (!rows || rows.length === 0) {
      return new NextResponse("Media not found", { status: 404 });
    }

    const media = rows[0];

    // If media is a direct URL redirect
    if (media.url && !media.data) {
      return NextResponse.redirect(media.url);
    }

    // If media contains base64/buffer payload
    if (media.data) {
      const mimeType = media.content_type || media.mime_type || "image/jpeg";
      const base64Data = media.data.replace(/^data:[^;]+;base64,/, "");
      const buffer = Buffer.from(base64Data, "base64");

      return new NextResponse(buffer, {
        headers: {
          "Content-Type": mimeType,
          "Cache-Control": "public, max-age=31536000, immutable",
        },
      });
    }

    return new NextResponse("Media content unavailable", { status: 404 });
  } catch (error) {
    console.error("Error serving media:", error);
    return new NextResponse("Internal Server Error", { status: 500 });
  }
}