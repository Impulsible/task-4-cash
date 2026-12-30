import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth/session";
import { db } from "@/db";
import { bookings, bookingEvents, users } from "@/db/schema";
import { eq, and, asc } from "drizzle-orm";

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  const user = await getCurrentUser();
  if (!user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  // 1. Verify user is participant
  const [booking] = await db
    .select({
      id: bookings.id,
      customerId: bookings.customerId,
      taskerId: bookings.taskerId,
      status: bookings.status,
    })
    .from(bookings)
    .where(eq(bookings.id, id))
    .limit(1);

  if (!booking || (booking.customerId !== user.id && booking.taskerId !== user.id)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  // 2. Fetch Chat Messages from bookingEvents
  const events = await db
    .select({
      id: bookingEvents.id,
      senderId: bookingEvents.actorId,
      content: bookingEvents.description,
      createdAt: bookingEvents.createdAt,
      senderName: users.name,
      senderImage: users.image,
    })
    .from(bookingEvents)
    .leftJoin(users, eq(bookingEvents.actorId, users.id))
    .where(
      and(
        eq(bookingEvents.bookingId, id),
        eq(bookingEvents.eventType, "chat.message"),
      ),
    )
    .orderBy(asc(bookingEvents.createdAt));

  const chatMessages = events.map((e) => ({
    id: e.id,
    senderId: e.senderId,
    content: e.content,
    createdAt: e.createdAt,
    senderName: e.senderName || "User",
    senderImage: e.senderImage,
  }));

  return NextResponse.json({ messages: chatMessages });
}

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  const user = await getCurrentUser();
  if (!user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const [booking] = await db
    .select({
      id: bookings.id,
      customerId: bookings.customerId,
      taskerId: bookings.taskerId,
      status: bookings.status,
    })
    .from(bookings)
    .where(eq(bookings.id, id))
    .limit(1);

  if (!booking || (booking.customerId !== user.id && booking.taskerId !== user.id)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  // 🛡️ ENFORCE "PAY FIRST": Block sending messages before escrow is paid
  if (booking.status === "awaiting_payment") {
    return NextResponse.json(
      {
        error:
          "Escrow funds must be deposited before direct communication unlocks.",
      },
      { status: 403 },
    );
  }

  const { content } = await req.json();
  const cleanText = typeof content === "string" ? content.trim() : "";

  if (!cleanText) {
    return NextResponse.json(
      { error: "Message content cannot be empty" },
      { status: 400 },
    );
  }

  const [event] = await db
    .insert(bookingEvents)
    .values({
      bookingId: id,
      actorId: user.id,
      eventType: "chat.message",
      description: cleanText,
      createdAt: new Date(),
    })
    .returning();

  return NextResponse.json({
    message: {
      id: event.id,
      senderId: user.id,
      content: event.description,
      createdAt: event.createdAt,
      senderName: user.name || "User",
      senderImage: user.image,
    },
  });
}