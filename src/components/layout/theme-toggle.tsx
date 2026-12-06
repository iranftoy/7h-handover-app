"use client";

import { Moon, Sun } from "lucide-react";

export function ThemeToggle() {
  function toggle() {
    const root = document.documentElement;
    root.classList.add("theme-animating");

    requestAnimationFrame(() => {
      const isDark = root.classList.toggle("dark");
      try {
        localStorage.setItem("7h-theme", isDark ? "dark" : "light");
      } catch {
        /* ignore */
      }
    });

    window.setTimeout(() => root.classList.remove("theme-animating"), 420);
  }

  return (
    <button
      onClick={toggle}
      aria-label="切换深色 / 浅色模式"
      title="切换深色 / 浅色模式"
      className="md-btn relative flex h-10 w-10 items-center justify-center rounded-full text-on-surface-variant transition-colors duration-200 hover:bg-on-surface/5 hover:text-on-surface"
    >
      <Moon className="absolute h-5 w-5 rotate-0 scale-100 transition-[transform,opacity] duration-500 ease-[var(--md-ease-emphasized)] dark:-rotate-90 dark:scale-0 dark:opacity-0" />
      <Sun className="absolute h-5 w-5 rotate-90 scale-0 opacity-0 transition-[transform,opacity] duration-500 ease-[var(--md-ease-emphasized)] dark:rotate-0 dark:scale-100 dark:opacity-100" />
    </button>
  );
}
