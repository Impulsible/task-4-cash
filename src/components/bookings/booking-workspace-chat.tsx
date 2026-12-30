"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import Image from "next/image";
import {
  Send,
  Lock,
  ShieldCheck,
  AlertCircle,
  MessageSquare,
  Loader2,
} from "lucide-react";

interface Message {
  id: string;
  senderId: string;
  content: string;
  createdAt: string;
  senderName: string;
  senderImage?: string | null;
}

interface BookingWorkspaceChatProps {
  bookingId: string;
  currentUserId: string;
  isEscrowFunded: boolean;
  counterpartName: string;
  counterpartImage?: string | null;
}

export function BookingWorkspaceChat({
  bookingId,
  currentUserId,
  isEscrowFunded,
  counterpartName,
  counterpartImage,
}: BookingWorkspaceChatProps) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [text, setText] = useState("");
  const [loading, setLoading] = useState(false);
  const [initialLoaded, setInitialLoaded] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const chatContainerRef = useRef<HTMLDivElement>(null);
  const isUserScrolledUpRef = useRef(false);

  // Container-isolated scroll (will NOT scroll the outer window)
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
    // User is considered scrolled up if more than 80px away from bottom
    const distanceFromBottom = el.scrollHeight - el.scrollTop - el.clientHeight;
    isUserScrolledUpRef.current = distanceFromBottom > 80;
  };

  const fetchMessages = useCallback(async () => {
    try {
      const res = await fetch(`/api/bookings/${bookingId}/messages`, {
        cache: "no-store",
      });
      if (res.ok) {
        const data = await res.json();
        const incomingMessages: Message[] = data.messages || [];

        setMessages((prev) => {
          // Prevent unnecessary re-renders if messages haven't changed
          if (
            prev.length === incomingMessages.length &&
            prev[prev.length - 1]?.id === incomingMessages[incomingMessages.length - 1]?.id
          ) {
            return prev;
          }
          return incomingMessages;
        });

        if (!initialLoaded) {
          setInitialLoaded(true);
          // Initial scroll to bottom
          requestAnimationFrame(() => scrollToBottom(false));
        } else if (!isUserScrolledUpRef.current) {
          // Only auto-scroll if user is already at the bottom
          requestAnimationFrame(() => scrollToBottom(true));
        }
      }
    } catch (e) {
      console.error("[CHAT_FETCH_ERROR]:", e);
    }
  }, [bookingId, initialLoaded, scrollToBottom]);

  useEffect(() => {
    fetchMessages();
    const interval = setInterval(fetchMessages, 4000);
    return () => clearInterval(interval);
  }, [fetchMessages]);

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanText = text.trim();
    if (!cleanText || loading || !isEscrowFunded) return;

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
          errData.error || "Failed to send message. Please try again."
        );
      }
    } catch {
      setErrorMessage("Network error. Please check your internet connection.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      id="workspace-chat"
      className="flex flex-col h-115 sm:h-125 w-full rounded-2xl sm:rounded-3xl border border-slate-200/90 bg-white shadow-xs dark:border-slate-800 dark:bg-slate-900 overflow-hidden"
    >
      {/* Header */}
      <div className="flex items-center justify-between border-b border-slate-100 bg-slate-50/80 px-4 py-3 dark:border-slate-800 dark:bg-slate-800/50">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="relative h-8 w-8 rounded-full overflow-hidden bg-[#087F5B] text-white flex items-center justify-center text-xs font-bold shrink-0">
            {counterpartImage ? (
              <Image
                src={counterpartImage}
                alt={counterpartName}
                width={32}
                height={32}
                className="h-full w-full object-cover"
              />
            ) : (
              (counterpartName.charAt(0) || "U").toUpperCase()
            )}
            <span
              className={`absolute bottom-0 right-0 h-2 w-2 rounded-full border-2 border-white dark:border-slate-900 ${
                isEscrowFunded ? "bg-emerald-500" : "bg-amber-500"
              }`}
            />
          </div>
          <div className="min-w-0">
            <h3 className="text-xs font-bold text-slate-900 dark:text-white truncate">
              {counterpartName}
            </h3>
            <p className="text-[10px] text-slate-500 dark:text-slate-400 truncate">
              {isEscrowFunded ? "Secure Escrow Chat" : "Pre-Escrow Locked"}
            </p>
          </div>
        </div>

        {isEscrowFunded ? (
          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100/80 px-2 py-0.5 text-[10px] font-bold text-emerald-800 dark:bg-emerald-950/70 dark:text-emerald-300 shrink-0">
            <ShieldCheck className="h-3 w-3" />
            <span className="hidden xs:inline">Protected</span>
          </span>
        ) : (
          <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-800 dark:bg-amber-950/70 dark:text-amber-300 shrink-0">
            <Lock className="h-3 w-3" />
            <span className="hidden xs:inline">Locked</span>
          </span>
        )}
      </div>

      {/* Message Stream */}
      <div
        ref={chatContainerRef}
        onScroll={handleScroll}
        className="flex-1 overflow-y-auto overscroll-contain p-3.5 sm:p-4 space-y-3 bg-slate-50/40 dark:bg-slate-900/40"
      >
        {messages.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center text-center p-4 text-slate-400">
            <div className="h-10 w-10 rounded-2xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-400 mb-2">
              <MessageSquare className="h-5 w-5" />
            </div>
            <p className="text-xs font-bold text-slate-700 dark:text-slate-300">
              Workspace Chat Ready
            </p>
            <p className="text-[11px] mt-1 max-w-60 text-slate-500 leading-relaxed">
              {isEscrowFunded
                ? `Discuss arrival timing, building gate codes, or tooling with ${counterpartName}.`
                : "Chat unlocks automatically once client escrow deposit confirms."}
            </p>
          </div>
        ) : (
          messages.map((m) => {
            const isMe = m.senderId === currentUserId;
            return (
              <div
                key={m.id}
                className={`flex gap-2 ${isMe ? "justify-end" : "justify-start"}`}
              >
                {!isMe && (
                  <div className="h-6 w-6 rounded-full bg-[#087F5B] text-white flex items-center justify-center text-[9px] font-bold shrink-0 mt-0.5 overflow-hidden">
                    {m.senderImage ? (
                      <Image
                        src={m.senderImage}
                        alt="Avatar"
                        width={24}
                        height={24}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      (m.senderName?.charAt(0) || "U").toUpperCase()
                    )}
                  </div>
                )}
                <div
                  className={`max-w-[80%] rounded-2xl px-3.5 py-2 text-xs leading-relaxed shadow-2xs wrap-break-word ${
                    isMe
                      ? "bg-[#087F5B] text-white rounded-br-xs"
                      : "bg-white text-slate-800 border border-slate-200/80 dark:bg-slate-800 dark:border-slate-700/80 dark:text-slate-100 rounded-bl-xs"
                  }`}
                >
                  <p className="whitespace-pre-wrap">{m.content}</p>
                  <span
                    className={`block mt-1 text-[9px] font-medium text-right ${
                      isMe ? "text-emerald-200" : "text-slate-400"
                    }`}
                  >
                    {new Date(m.createdAt).toLocaleTimeString([], {
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                  </span>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Error Notice */}
      {errorMessage && (
        <div className="flex items-center gap-1.5 bg-rose-50 px-3 py-1.5 text-[11px] font-semibold text-rose-700 dark:bg-rose-950/60 dark:text-rose-300 border-t border-rose-200 dark:border-rose-900">
          <AlertCircle className="h-3.5 w-3.5 shrink-0" />
          <span className="truncate">{errorMessage}</span>
        </div>
      )}

      {/* Input or Locked State */}
      {isEscrowFunded ? (
        <form
          onSubmit={handleSend}
          className="p-2.5 sm:p-3 border-t border-slate-100 dark:border-slate-800 bg-white dark:bg-slate-900 flex items-center gap-2"
        >
          <input
            type="text"
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder={`Message ${counterpartName}...`}
            className="flex-1 min-h-9.5 bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 rounded-xl px-3 text-xs text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-1.5 focus:ring-[#087F5B]"
          />
          <button
            type="submit"
            disabled={loading || !text.trim()}
            className="h-9 w-9 rounded-xl bg-[#087F5B] text-white flex items-center justify-center transition hover:bg-[#066347] disabled:opacity-40 shrink-0 shadow-xs"
          >
            {loading ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Send className="h-4 w-4" />
            )}
          </button>
        </form>
      ) : (
        <div className="p-3 border-t border-slate-100 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-800/30 flex items-center justify-center gap-1.5 text-xs font-bold text-slate-500">
          <Lock className="h-3.5 w-3.5 text-amber-600" />
          <span>Locked until escrow is deposited</span>
        </div>
      )}
    </div>
  );
}