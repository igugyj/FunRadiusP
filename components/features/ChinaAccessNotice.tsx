"use client";

import { useEffect, useState } from "react";
import { useLanguage } from "@/lib/i18n";

const DISMISS_KEY = "china-access-notice-dismissed-v1";

// Mainland China time zones. Modern engines canonicalize most aliases to
// Asia/Shanghai, but older ICU data may still return the legacy names.
const MAINLAND_CHINA_TIME_ZONES = new Set([
  "Asia/Shanghai",
  "Asia/Chongqing",
  "Asia/Chungking",
  "Asia/Harbin",
  "Asia/Urumqi",
  "Asia/Kashgar",
  "PRC",
]);

function isSimplifiedChinese(language: string): boolean {
  const normalized = language.toLowerCase();
  return (
    normalized === "zh" ||
    normalized === "zh-cn" ||
    normalized === "zh-hans" ||
    normalized.startsWith("zh-hans-")
  );
}

function isLikelyMainlandChina(): boolean {
  try {
    const timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone;
    if (MAINLAND_CHINA_TIME_ZONES.has(timeZone)) {
      return true;
    }

    // Some mainland users set their system time zone to a neighboring UTC+8
    // zone (for example Asia/Singapore). Fall back to language + offset so
    // they still get the notice.
    const utcOffsetMinutes = -new Date().getTimezoneOffset();
    const languages =
      navigator.languages && navigator.languages.length > 0
        ? navigator.languages
        : [navigator.language];

    return (
      utcOffsetMinutes === 480 &&
      languages.some((language) => isSimplifiedChinese(language))
    );
  } catch {
    return false;
  }
}

export default function ChinaAccessNotice() {
  const { t } = useLanguage();
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    try {
      if (window.localStorage.getItem(DISMISS_KEY) === "1") {
        return;
      }
    } catch {
      // Storage can be unavailable (private mode or blocked cookies).
    }

    if (isLikelyMainlandChina()) {
      setVisible(true);
    }
  }, []);

  const dismiss = () => {
    setVisible(false);
    try {
      window.localStorage.setItem(DISMISS_KEY, "1");
    } catch {
      // Storage can be unavailable (private mode or blocked cookies).
    }
  };

  if (!visible) {
    return null;
  }

  return (
    <p
      className="text-sm text-center max-w-2xl -mt-2 mb-4"
      style={{ color: "var(--text)" }}
    >
      <span style={{ opacity: 0.65 }}>{t("home.ipNotice.message")}</span>
      <button
        type="button"
        onClick={dismiss}
        aria-label={t("home.ipNotice.dismiss")}
        className="ml-1.5 inline-flex h-6 w-6 items-center justify-center rounded-full align-middle text-base leading-none transition-opacity hover:opacity-100"
        style={{ color: "var(--primary)", opacity: 0.65 }}
      >
        ×
      </button>
    </p>
  );
}
