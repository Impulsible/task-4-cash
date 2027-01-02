"use client";

import { useState, useEffect, useRef, useCallback, useId } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  Send,
  Lock,
  ShieldCheck,
  AlertCircle,
  MessageSquare,
  Loader2,
  ShieldAlert,
  CheckCircle2,
  Repeat,
  Archive,
  Ban,
} from "lucide-react";

export interface Message {
  id: string;
  senderId: string;
  content: string;
  createdAt: string | Date;
  senderName: string;
  senderImage?: string | null;
}

export interface BookingWorkspaceChatProps {
  bookingId: string;
  currentUserId: string;
  isEscrowFunded: boolean;
  bookingStatus?: string; // "awaiting_payment" | "confirmed" | "in_progress" | "completed" | "disputed" | "cancelled"
  counterpartName: string;
  counterpartImage?: string | null;
  isCustomer?: boolean;
  taskerProfileSlug?: string | null;
}

export function BookingWorkspaceChat({
  bookingId,
  currentUserId,
  isEscrowFunded,
  bookingStatus = "in_progress",
  counterpartName,
  counterpartImage,
  isCustomer = false,
  taskerProfileSlug,
}: BookingWorkspaceChatProps) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [text, setText] = useState<string>("");
  const [loading, setLoading] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const inputId = useId();
  const chatContainerRef = useRef<HTMLDivElement>(null);
  const isUserScrolledUpRef = useRef<boolean>(false);
  const initialLoadedRef = useRef<boolean>(false);

  // Derived state for lockouts
  const isCompleted = bookingStatus === "completed";
  const isCancelled = bookingStatus === "cancelled";
  const isDisputed = bookingStatus === "disputed";
  const isArchived = isCompleted || isCancelled;
  const canSendMessage = isEscrowFunded && !isArchived && !isDisputed;

  const scrollToBottom = useCallback((smooth = true) => {
    const el = chatContainerRef.current;
    if (!el) return;
    el.scrollTo({
      top: el.scrollHeight,
      behavior: smooth ? "smooth" : "auto",
    });
  }, []);

  const handleScroll = () => {
    const el = chatContainerRef.current;
    if (!el) return;
    const distanceFromBottom = el.scrollHeight - el.scrollTop - el.clientHeight;
    isUserScrolledUpRef.current = distanceFromBottom > 70;
  };

  const formatMessageTime = (dateInput: string | Date): string => {
    try {
      const d = new Date(dateInput);
      return new Intl.DateTimeFormat("en-NG", {
        hour: "numeric",
        minute: "2-digit",
        hour12: true,
      }).format(d);
    } catch {
      return "";
    }
  };

  // Resilient message polling with AbortController and stable dependencies
  useEffect(() => {
    let isMounted = true;
    const controller = new AbortController();

    async function fetchChatMessages() {
      try {
        const res = await fetch(`/api/bookings/${bookingId}/messages`, {
          cache: "no-store",
          signal: controller.signal,
        });

        if (res.ok && isMounted) {
          const data = await res.json();
          const incomingMessages: Message[] = data.messages || [];

          setMessages((prev) => {
            if (
              prev.length === incomingMessages.length &&
              prev[prev.length - 1]?.id ===
                incomingMessages[incomingMessages.length - 1]?.id
            ) {
              return prev;
            }
            return incomingMessages;
          });

          if (!initialLoadedRef.current) {
            initialLoadedRef.current = true;
            requestAnimationFrame(() => scrollToBottom(false));
          } else if (!isUserScrolledUpRef.current) {
            requestAnimationFrame(() => scrollToBottom(true));
          }
        }
      } catch (err: unknown) {
        if (err instanceof Error && err.name !== "AbortError") {
          console.error("[CHAT_FETCH_ERROR]:", err);
        }
      }
    }

    fetchChatMessages();

    let intervalId: NodeJS.Timeout | null = null;
    if (!isArchived) {
      intervalId = setInterval(fetchChatMessages, 4000);
    }

    return () => {
      isMounted = false;
      controller.abort();
      if (intervalId) clearInterval(intervalId);
    };
  }, [bookingId, isArchived, scrollToBottom]);

  const handleSend = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const cleanText = text.trim();
    if (!cleanText || loading || !canSendMessage) return;

    setLoading(true);
    setErrorMessage(null);

    try {
      const res = await fetch(`/api/bookings/${bookingId}/messages`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content: cleanText }),
      });

      if (res.ok) {
        const data = await res.json();
        setText("");
        setMessages((prev) => [...prev, data.message]);
        isUserScrolledUpRef.current = false;
        requestAnimationFrame(() => scrollToBottom(true));
      } else {
        const errData = await res.json().catch(() => ({}));
        setErrorMessage(
          errData.error || "Message delivery failed. Please check network."
        );
      }
    } catch {
      setErrorMessage("Network error. Please check your internet connection.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <section
      id="workspace-chat"
      aria-label={`Workspace chat with ${counterpartName}`}
      className="flex flex-col h-115 sm:h-135 w-full rounded-2xl sm:rounded-3xl border border-slate-200/90 bg-white shadow-xs dark:border-slate-800 dark:bg-slate-900 overflow-hidden"
    >
      {/* Header */}
      <header className="flex items-center justify-between border-b border-slate-100 bg-slate-50/80 px-4 py-3 dark:border-slate-800 dark:bg-slate-800/40">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="relative h-9 w-9 rounded-xl overflow-hidden bg-linear-to-br from-emerald-600 to-teal-800 text-white flex items-center justify-center text-xs font-bold shrink-0 shadow-2xs">
            {counterpartImage ? (
              <Image
                src={counterpartImage}
                alt={counterpartName}
                fill
                className="object-cover"
                sizes="36px"
              />
            ) : (
              (counterpartName.trim().charAt(0) || "U").toUpperCase()
            )}
            <span
              className={`absolute bottom-0 right-0 h-2.5 w-2.5 rounded-full border-2 border-white dark:border-slate-900 ${
                isCompleted
                  ? "bg-slate-400"
                  : isEscrowFunded
                  ? "bg-emerald-500 animate-pulse"
                  : "bg-amber-500"
              }`}
              aria-hidden="true"
            />
          </div>

          <div className="min-w-0">
            <h3 className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white truncate">
              {counterpartName}
            </h3>
            <p className="text-[10px] sm:text-[11px] font-medium text-slate-500 dark:text-slate-400 truncate">
              {isCompleted
                ? "Archived Transcript"
                : isCancelled
                ? "Cancelled Booking"
                : isDisputed
                ? "Mediation Review"
                : isEscrowFunded
                ? "Active Escrow Channel"
                : "Deposit Pending"}
            </p>
          </div>
        </div>

        {/* Status Pill in Header */}
        {isCompleted ? (
          <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-1 text-[10px] sm:text-xs font-bold text-slate-700 border border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700 shrink-0">
            <Archive className="h-3 w-3 sm:h-3.5 sm:w-3.5" aria-hidden="true" />
            <span>Job Completed</span>
          </span>
        ) : isCancelled ? (
          <span className="inline-flex items-center gap-1 rounded-full bg-rose-50 px-2.5 py-1 text-[10px] sm:text-xs font-bold text-rose-700 border border-rose-200 dark:bg-rose-950/60 dark:text-rose-300 dark:border-rose-900 shrink-0">
            <Ban className="h-3 w-3" aria-hidden="true" />
            <span>Cancelled</span>
          </span>
        ) : isEscrowFunded ? (
          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-[10px] sm:text-xs font-bold text-emerald-700 border border-emerald-200/80 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800 shrink-0">
            <ShieldCheck className="h-3 w-3 sm:h-3.5 sm:w-3.5" aria-hidden="true" />
            <span>Escrow Protected</span>
          </span>
        ) : (
          <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-1 text-[10px] sm:text-xs font-bold text-amber-800 border border-amber-200/80 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-800 shrink-0">
            <Lock className="h-3 w-3" aria-hidden="true" />
            <span>Deposit Locked</span>
          </span>
        )}
      </header>

      {/* Safety / Status Banner */}
      {isCompleted ? (
        <div className="flex items-center gap-2 bg-slate-100/80 px-4 py-2 text-[11px] text-slate-700 border-b border-slate-200/80 dark:bg-slate-800/40 dark:text-slate-300 dark:border-slate-800 shrink-0">
          <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
          <p className="truncate">
            Work confirmed &amp; funds released. Transcript is archived for record and receipt verification.
          </p>
        </div>
      ) : canSendMessage ? (
        <div className="flex items-center gap-2 bg-emerald-50/60 px-4 py-2 text-[11px] text-emerald-900 border-b border-emerald-100 dark:bg-emerald-950/20 dark:text-emerald-300 dark:border-emerald-900/40 shrink-0">
          <ShieldAlert className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
          <p className="truncate">
            Keep communications here. Never accept off-platform payments to preserve your refund guarantee.
          </p>
        </div>
      ) : null}

      {/* Message History Stream */}
      <div
        ref={chatContainerRef}
        onScroll={handleScroll}
        role="log"
        aria-live="polite"
        aria-relevant="additions text"
        aria-label={`Message history with ${counterpartName}`}
        className="flex-1 overflow-y-auto overscroll-contain p-3.5 sm:p-4 space-y-3 bg-slate-50/40 dark:bg-slate-950/40"
      >
        {messages.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center text-center p-4 sm:p-6 text-slate-400">
            <div className="h-11 w-11 rounded-2xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 flex items-center justify-center text-slate-400 shadow-2xs mb-2.5">
              <MessageSquare className="h-5 w-5" aria-hidden="true" />
            </div>
            <p className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300">
              {isCompleted ? "Workspace Concluded" : "Workspace Conversation Ready"}
            </p>
            <p className="text-xs mt-1 max-w-xs text-slate-500 dark:text-slate-400 leading-relaxed">
              {isCompleted
                ? "No active messages are pending. This contract is closed."
                : isEscrowFunded
                ? `Coordinate access, milestone timing, and exact job requirements directly with ${counterpartName}.`
                : "Chat channel unlocks automatically once the client's escrow deposit is confirmed."}
            </p>
          </div>
        ) : (
          messages.map((m) => {
            const isMe = m.senderId === currentUserId;
            const timeString = formatMessageTime(m.createdAt);

            return (
              <div
                key={m.id}
                className={`flex gap-2.5 ${isMe ? "justify-end" : "justify-start"}`}
              >
                {!isMe && (
                  <div className="relative h-7 w-7 rounded-lg overflow-hidden bg-emerald-600 text-white flex items-center justify-center text-[10px] font-bold shrink-0 mt-0.5 shadow-2xs">
                    {m.senderImage ? (
                      <Image
                        src={m.senderImage}
                        alt=""
                        fill
                        className="object-cover"
                        sizes="28px"
                      />
                    ) : (
                      (m.senderName?.trim().charAt(0) || "U").toUpperCase()
                    )}
                  </div>
                )}

                <div
                  className={`max-w-[85%] sm:max-w-[75%] rounded-2xl px-3.5 py-2.5 text-xs sm:text-[13px] leading-relaxed wrap-break-word shadow-2xs ${
                    isMe
                      ? "bg-emerald-600 text-white rounded-br-xs"
                      : "bg-white text-slate-900 border border-slate-200/80 dark:bg-slate-800 dark:border-slate-700 dark:text-slate-100 rounded-bl-xs"
                  }`}
                >
                  <p className="whitespace-pre-wrap">{m.content}</p>
                  {timeString && (
                    <span
                      className={`block mt-1 text-[10px] text-right font-medium ${
                        isMe ? "text-emerald-100" : "text-slate-400 dark:text-slate-500"
                      }`}
                    >
                      {timeString}
                    </span>
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Error Notice */}
      {errorMessage && (
        <div
          role="alert"
          className="flex items-center gap-2 bg-rose-50 px-4 py-2 text-xs font-semibold text-rose-700 dark:bg-rose-950/60 dark:text-rose-300 border-t border-rose-200 dark:border-rose-900"
        >
          <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span className="truncate">{errorMessage}</span>
        </div>
      )}

      {/* Contextual Footer Area: Input Bar vs. Locked/Archived Banner */}
      {isCompleted ? (
        <footer className="p-3 sm:p-4 border-t border-slate-100 dark:border-slate-800 bg-slate-50/90 dark:bg-slate-800/60 flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 w-full sm:w-auto">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700 dark:bg-emerald-950/80 dark:text-emerald-400">
              <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
            </div>
            <div>
              <p className="text-xs font-bold text-slate-800 dark:text-slate-100">
                Task Completed &amp; Verified
              </p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Messaging is locked. Escrow payout has been settled.
              </p>
            </div>
          </div>

          {/* Re-book funnel for Customer */}
          {isCustomer && taskerProfileSlug && (
            <Link
              href={`/taskers/${taskerProfileSlug}`}
              className="inline-flex min-h-11 w-full sm:w-auto items-center justify-center gap-1.5 rounded-xl bg-emerald-600 px-4 text-xs font-bold text-white shadow-xs transition hover:bg-emerald-700 active:scale-95 shrink-0"
            >
              <Repeat className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Book {counterpartName} Again</span>
            </Link>
          )}
        </footer>
      ) : isCancelled ? (
        <footer className="p-3.5 border-t border-slate-100 dark:border-slate-800 bg-slate-50/90 dark:bg-slate-800/40 flex items-center justify-center gap-2 text-xs font-bold text-slate-500 dark:text-slate-400">
          <Ban className="h-4 w-4 text-slate-400" aria-hidden="true" />
          <span>This booking was cancelled. Messaging channel is closed.</span>
        </footer>
      ) : isDisputed ? (
        <footer className="p-3.5 border-t border-slate-100 dark:border-slate-800 bg-amber-50/80 dark:bg-amber-950/30 flex items-center justify-center gap-2 text-xs font-bold text-amber-800 dark:text-amber-300">
          <AlertCircle className="h-4 w-4 text-amber-600 dark:text-amber-400" aria-hidden="true" />
          <span>Workspace paused during dispute mediation. Support is reviewing.</span>
        </footer>
      ) : isEscrowFunded ? (
        <form
          onSubmit={handleSend}
          className="p-2.5 sm:p-3 border-t border-slate-100 dark:border-slate-800 bg-white dark:bg-slate-900 flex items-center gap-2"
        >
          <label htmlFor={inputId} className="sr-only">
            Type message to {counterpartName}
          </label>
          <input
            id={inputId}
            type="text"
            value={text}
            onChange={(e) => setText(e.target.value)}
            disabled={loading}
            placeholder={`Message ${counterpartName}...`}
            className="flex-1 min-h-11 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3.5 text-xs sm:text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-600 dark:focus:border-emerald-500"
          />

          <button
            type="submit"
            disabled={loading || !text.trim()}
            aria-busy={loading}
            aria-label={`Send message to ${counterpartName}`}
            className="min-h-11 min-w-11 rounded-xl bg-emerald-600 text-white flex items-center justify-center transition hover:bg-emerald-700 active:scale-95 disabled:pointer-events-none disabled:opacity-40 shrink-0 cursor-pointer shadow-xs"
          >
            {loading ? (
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            ) : (
              <Send className="h-4 w-4" aria-hidden="true" />
            )}
          </button>
        </form>
      ) : (
        <footer className="p-3.5 border-t border-slate-100 dark:border-slate-800 bg-slate-50/90 dark:bg-slate-800/40 flex items-center justify-center gap-2 text-xs font-bold text-slate-500 dark:text-slate-400">
          <Lock className="h-4 w-4 text-amber-600 dark:text-amber-400 shrink-0" aria-hidden="true" />
          <span>Messaging unlocked once client escrow deposit confirms</span>
        </footer>
      )}
    </section>
  );
}