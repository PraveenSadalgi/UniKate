"use client";

import { useEffect, useSyncExternalStore, type ReactNode } from "react";

export type UniKateTheme = "light" | "dark";

const THEME_STORAGE_KEY = "unikate_theme";
const listeners = new Set<() => void>();

function notifyThemeListeners() {
  for (const listener of listeners) {
    listener();
  }
}

export function applyUniKateTheme(next: UniKateTheme) {
  if (typeof document !== "undefined") {
    const root = document.documentElement;
    root.classList.toggle("dark", next === "dark");
    root.dataset.theme = next;
  }
  try {
    if (typeof window !== "undefined") {
      window.localStorage.setItem(THEME_STORAGE_KEY, next);
    }
  } catch {
    // Ignore storage access errors in restricted frames
  }
  notifyThemeListeners();
}

export function toggleUniKateTheme() {
  const current = getThemeSnapshot();
  applyUniKateTheme(current === "dark" ? "light" : "dark");
}

function subscribeTheme(callback: () => void) {
  listeners.add(callback);
  return () => {
    listeners.delete(callback);
  };
}

function getThemeSnapshot(): UniKateTheme {
  if (typeof document === "undefined") return "light";
  return document.documentElement.classList.contains("dark") ? "dark" : "light";
}

function getServerThemeSnapshot(): UniKateTheme {
  return "light";
}

export function useUniKateTheme(): UniKateTheme {
  return useSyncExternalStore(
    subscribeTheme,
    getThemeSnapshot,
    getServerThemeSnapshot
  );
}

export function ThemeProvider({ children }: { children: ReactNode }) {
  useEffect(() => {
    let saved: UniKateTheme | null = null;
    try {
      const raw = window.localStorage.getItem(THEME_STORAGE_KEY);
      if (raw === "dark" || raw === "light") {
        saved = raw;
      }
    } catch {
      saved = null;
    }

    if (saved) {
      document.documentElement.classList.toggle("dark", saved === "dark");
      document.documentElement.dataset.theme = saved;
      notifyThemeListeners();
    }
  }, []);

  return <>{children}</>;
}
