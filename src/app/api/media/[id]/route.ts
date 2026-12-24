import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { sql } from "drizzle-orm";

export const dynamic = "force-dynamic";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;

    if (!id || typeof id !== "string") {
      return new NextResponse("Invalid file identifier", { status: 400 });
    }

    const query = await db.execute(sql`
      SELECT data, mime_type, file_name, file_size
      FROM media_bucket
      WHERE id = ${id}
      LIMIT 1;
    `);

    const row = (query as unknown as Array<{
      data: Buffer | Uint8Array | string;
      mime_type: string;
      file_name: string;
      file_size: number;
    }>)[0];

    if (!row || !row.data) {
      return new NextResponse("Media not found in bucket", { status: 404 });
    }

    let fileBuffer: Buffer;
    if (Buffer.isBuffer(row.data)) {
      fileBuffer = row.data;
    } else if (row.data instanceof Uint8Array) {
      fileBuffer = Buffer.from(row.data);
    } else if (typeof row.data === "string") {
      if (row.data.startsWith("\\x")) {
        fileBuffer = Buffer.from(row.data.slice(2), "hex");
      } else {
        fileBuffer = Buffer.from(row.data, "base64");
      }
    } else {
      fileBuffer = Buffer.from(row.data as unknown as Uint8Array);
    }

    const headers = new Headers();
    headers.set("Content-Type", row.mime_type || "application/octet-stream");
    headers.set("Content-Length", fileBuffer.length.toString());
    headers.set(
      "Content-Disposition",
      `inline; filename="${encodeURIComponent(row.file_name || id)}"`
    );
    headers.set("Cache-Control", "public, max-age=31536000, immutable");

    return new NextResponse(new Uint8Array(fileBuffer), {
      status: 200,
      headers,
    });
  } catch (error) {
    console.error("Error serving media from bucket:", error);
    return new NextResponse("Internal Server Error", { status: 500 });
  }
}