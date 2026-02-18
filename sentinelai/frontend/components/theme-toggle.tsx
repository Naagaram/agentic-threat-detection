"use client";

import { Moon, Sun } from "lucide-react";
import { useEffect, useState } from "react";
import { Button } from "./ui";

export function ThemeToggle() {
  const [dark, setDark] = useState(true);

  useEffect(() => {
    const root = document.documentElement;
    const stored = localStorage.getItem("sentinel-theme");
    const isDark = stored ? stored === "dark" : true;
    setDark(isDark);
    root.classList.toggle("dark", isDark);
  }, []);

  const toggle = () => {
    const next = !dark;
    setDark(next);
    document.documentElement.classList.toggle("dark", next);
    localStorage.setItem("sentinel-theme", next ? "dark" : "light");
  };

  return (
    <Button variant="secondary" size="sm" onClick={toggle}>
      {dark ? <Sun className="mr-2 h-4 w-4" /> : <Moon className="mr-2 h-4 w-4" />}
      {dark ? "Light" : "Dark"}
    </Button>
  );
}
