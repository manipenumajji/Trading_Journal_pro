import { useCallback, useEffect, useState } from "react";

export const SETTINGS_KEY = "tjp.settings.v1";

export type Settings = {
  theme: "dark" | "light";
  currency: string;
  timezone: string;
  defaultStrategy: string;
};

export const DEFAULT_SETTINGS: Settings = {
  theme: "dark",
  currency: "USD",
  timezone: "UTC",
  defaultStrategy: "SMC",
};

export const SETTINGS_EVENT = "tjp.settings.changed";

export function loadSettings(): Settings {
  if (typeof window === "undefined") return DEFAULT_SETTINGS;
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    return raw ? { ...DEFAULT_SETTINGS, ...JSON.parse(raw) } : DEFAULT_SETTINGS;
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export function useSettings() {
  const [settings, setSettings] = useState<Settings>(DEFAULT_SETTINGS);

  useEffect(() => {
    setSettings(loadSettings());
    const h = () => setSettings(loadSettings());
    window.addEventListener(SETTINGS_EVENT, h);
    window.addEventListener("storage", h);
    return () => {
      window.removeEventListener(SETTINGS_EVENT, h);
      window.removeEventListener("storage", h);
    };
  }, []);

  const update = useCallback(<K extends keyof Settings>(k: K, v: Settings[K]) => {
    const next = { ...loadSettings(), [k]: v };
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(next));
    window.dispatchEvent(new Event(SETTINGS_EVENT));
    setSettings(next);
  }, []);

  return { settings, update };
}

/** Currency formatter bound to the user's selected currency. */
export function useCurrency() {
  const { settings } = useSettings();
  const currency = settings.currency;
  const format = useCallback(
    (n: number) =>
      new Intl.NumberFormat(currency === "INR" ? "en-IN" : "en-US", {
        style: "currency",
        currency,
        maximumFractionDigits: 2,
      }).format(n || 0),
    [currency],
  );
  return { currency, format };
}
