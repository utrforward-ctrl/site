import { useEffect } from "react";
import { useLocation } from "wouter";

export const DEMO_KEY = "uchebnoe_demo_mode";

export function isDemoMode() {
  try { return sessionStorage.getItem(DEMO_KEY) === "1"; } catch { return false; }
}

export function exitDemoMode() {
  try { sessionStorage.removeItem(DEMO_KEY); } catch { /* */ }
}

export default function DemoPage() {
  const [, setLocation] = useLocation();

  useEffect(() => {
    try { sessionStorage.setItem(DEMO_KEY, "1"); } catch { /* */ }
    setLocation("/", { replace: true });
  }, [setLocation]);

  return null;
}
