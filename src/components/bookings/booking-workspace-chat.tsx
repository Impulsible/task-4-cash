"use client";

import { useState, useEffect, useRef, useCallback, useId } from "react";
import Image from "next/image";
import {
  Send,
  Lock,
  ShieldCheck,
  AlertCircle,
  MessageSquare,
  Loader2,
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
  const [text, setText] = useState<string>("");
  const [loading, setLoading] = useState<boolean>(false);
  const [initialLoaded, setInitialLoaded] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const inputId = useId();
  const chatContainerRef = useRef<HTMLDivElement>(null);
  const isUserScrolledUpRef = useRef<boolean>(false);

  // Container-isolated scroll (will NOT scroll outer browser window)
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
    isUserScrolledUpRef.current = distanceFromBottom > 80;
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

  // Resilient message polling with AbortController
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

          if (!initialLoaded) {
            setInitialLoaded(true);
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
    const intervalId = setInterval(fetchChatMessages, 4000);

    return () => {
      isMounted = false;
      controller.abort();
      clearInterval(intervalId);
    };
  }, [bookingId, initialLoaded, scrollToBottom]);

  const handleSend = async (e: React.FormEvent<HTMLFormElement>) => {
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
          errData.error || "Failed to deliver message. Please try again."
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
      className="flex flex-col h-120 sm:h-135 w-full rounded-2xl sm:rounded-3xl border border-slate-200 bg-white shadow-xs dark:border-slate-800 dark:bg-slate-900 overflow-hidden"
    >
      {/* Header */}
      <header className="flex items-center justify-between border-b border-slate-100 bg-slate-50/80 px-4 py-3 dark:border-slate-800 dark:bg-slate-800/50">
        <div className="flex items-center gap-3 min-w-0">
          <div className="relative h-9 w-9 rounded-full overflow-hidden bg-emerald-600 text-white flex items-center justify-center text-xs font-bold shrink-0">
            {counterpartImage ? (
              <Image
                src={counterpartImage}
                alt={counterpartName}
                width={36}
                height={36}
                className="h-full w-full object-cover"
              />
            ) : (
              (counterpartName.trim().charAt(0) || "U").toUpperCase()
            )}
            <span
              className={`absolute bottom-0 right-0 h-2.5 w-2.5 rounded-full border-2 border-white dark:border-slate-900 ${
                isEscrowFunded ? "bg-emerald-500" : "bg-amber-500"
              }`}
              aria-hidden="true"
            />
          </div>

          <div className="min-w-0">
            <h3 className="text-xs font-bold text-slate-900 dark:text-white truncate">
              {counterpartName}
            </h3>
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400 truncate">
              {isEscrowFunded ? "Secure Escrow Chat" : "Pre-Escrow Locked"}
            </p>
          </div>
        </div>

        {isEscrowFunded ? (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-100 px-2.5 py-1 text-xs font-bold text-emerald-800 dark:bg-emerald-950/70 dark:text-emerald-300 shrink-0">
            <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
            <span className="hidden xs:inline">Escrow Protected</span>
          </span>
        ) : (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-100 px-2.5 py-1 text-xs font-bold text-amber-800 dark:bg-amber-950/70 dark:text-amber-300 shrink-0">
            <Lock className="h-3.5 w-3.5" aria-hidden="true" />
            <span className="hidden xs:inline">Deposit Locked</span>
          </span>
        )}
      </header>

      {/* Message Stream */}
      <div
        ref={chatContainerRef}
        onScroll={handleScroll}
        role="log"
        aria-live="polite"
        aria-relevant="additions text"
        aria-label={`Message history with ${counterpartName}`}
        className="flex-1 overflow-y-auto overscroll-contain p-4 space-y-3.5 bg-slate-50/40 dark:bg-slate-900/40"
      >
        {messages.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center text-center p-6 text-slate-400">
            <div className="h-12 w-12 rounded-2xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-400 dark:text-slate-500 mb-3">
              <MessageSquare className="h-6 w-6" aria-hidden="true" />
            </div>
            <p className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300">
              Workspace Chat Ready
            </p>
            <p className="text-xs mt-1.5 max-w-xs text-slate-500 dark:text-slate-400 leading-relaxed">
              {isEscrowFunded
                ? `Discuss arrival timing, access details, or work specifications directly with ${counterpartName}.`
                : "Messaging unlocks automatically once the escrow deposit confirms."}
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
                  <div className="h-7 w-7 rounded-full bg-emerald-600 text-white flex items-center justify-center text-xs font-bold shrink-0 mt-0.5 overflow-hidden">
                    {m.senderImage ? (
                      <Image
                        src={m.senderImage}
                        alt=""
                        width={28}
                        height={28}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      (m.senderName?.trim().charAt(0) || "U").toUpperCase()
                    )}
                  </div>
                )}

                <div
                  className={`max-w-[85%] sm:max-w-[75%] rounded-2xl px-4 py-2.5 text-xs leading-relaxed wrap-break-word shadow-xs ${
                    isMe
                      ? "bg-emerald-600 text-white rounded-br-xs"
                      : "bg-white text-slate-900 border border-slate-200 dark:bg-slate-800 dark:border-slate-700 dark:text-slate-100 rounded-bl-xs"
                  }`}
                >
                  <p className="whitespace-pre-wrap">{m.content}</p>
                  {timeString && (
                    <span
                      className={`block mt-1 text-xs font-medium text-right ${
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

      {/* Form Input or Pre-Escrow Locked Banner */}
      {isEscrowFunded ? (
        <form
          onSubmit={handleSend}
          className="p-3 border-t border-slate-100 dark:border-slate-800 bg-white dark:bg-slate-900 flex items-center gap-2"
        >
          <label htmlFor={inputId} className="sr-only">
            Message {counterpartName}
          </label>
          <input
            id={inputId}
            type="text"
            value={text}
            onChange={(e) => setText(e.target.value)}
            disabled={loading}
            placeholder={`Message ${counterpartName}...`}
            className="flex-1 min-h-11 bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 rounded-xl px-3.5 text-xs text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-600 dark:focus:border-emerald-500"
          />

          <button
            type="submit"
            disabled={loading || !text.trim()}
            aria-busy={loading}
            aria-label={`Send message to ${counterpartName}`}
            className="min-h-11 min-w-11 rounded-xl bg-emerald-600 text-white flex items-center justify-center transition-colors hover:bg-emerald-700 active:bg-emerald-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-2 focus-visible:ring-offset-white dark:focus-visible:ring-offset-slate-900 disabled:pointer-events-none disabled:opacity-40 shrink-0 cursor-pointer shadow-xs"
          >
            {loading ? (
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            ) : (
              <Send className="h-4 w-4" aria-hidden="true" />
            )}
          </button>
        </form>
      ) : (
        <footer className="p-3.5 border-t border-slate-100 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-800/30 flex items-center justify-center gap-2 text-xs font-bold text-slate-500 dark:text-slate-400">
          <Lock className="h-4 w-4 text-amber-600 dark:text-amber-400 shrink-0" aria-hidden="true" />
          <span>Locked until client escrow deposit is confirmed</span>
        </footer>
      )}
    </section>
  );
}