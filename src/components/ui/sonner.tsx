"use client";

import * as React from "react";
import { useTheme } from "next-themes";
import { Toaster as Sonner, type ToasterProps } from "sonner";
import {
  CircleCheck,
  Info,
  TriangleAlert,
  OctagonX,
  Loader2,
} from "lucide-react";

export function Toaster({ ...props }: ToasterProps) {
  const { theme = "system" } = useTheme();

  return (
    <Sonner
      theme={theme as ToasterProps["theme"]}
      className="toaster group"
      richColors
      closeButton
      position="top-right"
      icons={{
        success: <CircleCheck className="h-4 w-4 text-brand-600 dark:text-brand-400" />,
        info: <Info className="h-4 w-4 text-navy-600 dark:text-navy-300" />,
        warning: <TriangleAlert className="h-4 w-4 text-gold-600 dark:text-gold-400" />,
        error: <OctagonX className="h-4 w-4 text-red-600 dark:text-red-400" />,
        loading: <Loader2 className="h-4 w-4 animate-spin text-brand-600" />,
      }}
      toastOptions={{
        style: {
          fontFamily: "var(--font-inter)",
          borderRadius: "0.875rem",
        },
        classNames: {
          toast:
            "group toast group-[.toaster]:bg-white group-[.toaster]:text-navy-950 group-[.toaster]:border-navy-900/10 group-[.toaster]:shadow-lg dark:group-[.toaster]:bg-navy-900 dark:group-[.toaster]:text-white dark:group-[.toaster]:border-navy-800",
          description: "group-[.toast]:text-navy-500 dark:group-[.toast]:text-navy-400 text-xs",
          actionButton:
            "group-[.toast]:bg-brand-600 group-[.toast]:text-white font-bold text-xs rounded-lg",
          cancelButton:
            "group-[.toast]:bg-navy-100 group-[.toast]:text-navy-900 font-bold text-xs rounded-lg dark:group-[.toast]:bg-navy-800 dark:group-[.toast]:text-navy-200",
        },
      }}
      {...props}
    />
  );
}