"use client";

import { useState, useEffect } from "react";
import { useLanguage } from "@/lib/i18n";
import {
  COLOR_STORAGE_KEY,
  RGB,
  computeThemeVars,
  parseEnvColor,
  rgbToHex,
} from "@/lib/theme-color";

interface ColorPickerProps {
  className?: string;
}

export default function ColorPicker({ className = "" }: ColorPickerProps) {
  const { t } = useLanguage();
  const [rgb, setRgb] = useState<RGB>(() =>
    parseEnvColor(process.env.NEXT_PUBLIC_DEFAULT_PRIMARY_COLOR)
  );
  const [isOpen, setIsOpen] = useState(false);

  const applyColors = (colorRgb: RGB) => {
    const root = document.documentElement;
    const isDark = root.classList.contains("dark");
    const vars = computeThemeVars(colorRgb, isDark);

    for (const [key, value] of Object.entries(vars)) {
      root.style.setProperty(key, value);
    }

    updateBodyGradient(vars["--gradient-start"], vars["--gradient-end"]);
  };

  useEffect(() => {
    let nextRgb: RGB;
    const savedColor = localStorage.getItem(COLOR_STORAGE_KEY);
    if (savedColor) {
      try {
        nextRgb = JSON.parse(savedColor);
      } catch {
        nextRgb = parseEnvColor(process.env.NEXT_PUBLIC_DEFAULT_PRIMARY_COLOR);
      }
    } else {
      nextRgb = parseEnvColor(process.env.NEXT_PUBLIC_DEFAULT_PRIMARY_COLOR);
    }
    setRgb(nextRgb);
    applyColors(nextRgb);
  }, []);

  const updateBodyGradient = (start: string, end: string) => {
    const style = document.createElement("style");
    style.id = "theme-gradient";
    style.textContent = `
      body {
        background: linear-gradient(180deg, ${start} 0%, ${end} 80%) !important;
      }
    `;
    const existingStyle = document.getElementById("theme-gradient");
    if (existingStyle) {
      existingStyle.remove();
    }
    document.head.appendChild(style);
  };

  const handleColorChange = (channel: "r" | "g" | "b", value: number) => {
    const newRgb = { ...rgb, [channel]: value };
    setRgb(newRgb);
    localStorage.setItem(COLOR_STORAGE_KEY, JSON.stringify(newRgb));
    applyColors(newRgb);
  };

  const handleReset = () => {
    localStorage.removeItem(COLOR_STORAGE_KEY);
    const defaultRgb = parseEnvColor(process.env.NEXT_PUBLIC_DEFAULT_PRIMARY_COLOR);
    setRgb(defaultRgb);
    applyColors(defaultRgb);
  };

  useEffect(() => {
    const observer = new MutationObserver((mutations) => {
      mutations.forEach((mutation) => {
        if (mutation.attributeName === "class") {
          applyColors(rgb);
        }
      });
    });

    observer.observe(document.documentElement, { attributes: true });
    return () => observer.disconnect();
  }, [rgb]);

  const currentHex = rgbToHex(rgb);

  return (
    <div className={`relative ${className}`}>
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="p-2 rounded-full hover:bg-gray-200 dark:hover:bg-gray-700 transition-colors"
        aria-label={t('theme.customColor')}
        style={{
          backgroundColor: "transparent",
        }}
      >
        <div
          className="w-5 h-5 rounded-full"
          style={{ backgroundColor: currentHex }}
        />
      </button>

      {isOpen && (
        <>
          <div
            className="fixed inset-0 z-40"
            onClick={() => setIsOpen(false)}
          />
          <div
            className="absolute right-0 mt-2 z-50 rounded-lg shadow-lg p-4 w-72"
            style={{
              backgroundColor: "var(--background)",
              border: "1px solid var(--secondary)",
            }}
          >
            <div className="space-y-4">
              <div className="text-center">
                <div
                  className="w-16 h-16 rounded-full mx-auto mb-2"
                  style={{ backgroundColor: currentHex }}
                />
                <div
                  className="text-sm font-mono"
                  style={{ color: "var(--text)" }}
                >
                  {currentHex}
                </div>
              </div>

              <div className="space-y-3">
                <div>
                  <div
                    className="flex justify-between text-sm mb-1"
                    style={{ color: "var(--text)" }}
                  >
                    <span>{t('theme.red')}</span>
                    <span>{rgb.r}</span>
                  </div>
                  <input
                    type="range"
                    min="0"
                    max="255"
                    value={rgb.r}
                    onChange={(e) =>
                      handleColorChange("r", parseInt(e.target.value))
                    }
                    className="w-full h-2 rounded-lg appearance-none cursor-pointer"
                    style={{
                      background: `linear-gradient(to right, #000000, #ff0000)`,
                    }}
                  />
                </div>

                <div>
                  <div
                    className="flex justify-between text-sm mb-1"
                    style={{ color: "var(--text)" }}
                  >
                    <span>{t('theme.green')}</span>
                    <span>{rgb.g}</span>
                  </div>
                  <input
                    type="range"
                    min="0"
                    max="255"
                    value={rgb.g}
                    onChange={(e) =>
                      handleColorChange("g", parseInt(e.target.value))
                    }
                    className="w-full h-2 rounded-lg appearance-none cursor-pointer"
                    style={{
                      background: `linear-gradient(to right, #000000, #00ff00)`,
                    }}
                  />
                </div>

                <div>
                  <div
                    className="flex justify-between text-sm mb-1"
                    style={{ color: "var(--text)" }}
                  >
                    <span>{t('theme.blue')}</span>
                    <span>{rgb.b}</span>
                  </div>
                  <input
                    type="range"
                    min="0"
                    max="255"
                    value={rgb.b}
                    onChange={(e) =>
                      handleColorChange("b", parseInt(e.target.value))
                    }
                    className="w-full h-2 rounded-lg appearance-none cursor-pointer"
                    style={{
                      background: `linear-gradient(to right, #000000, #0000ff)`,
                    }}
                  />
                </div>
              </div>

              <button
                type="button"
                onClick={handleReset}
                className="w-full py-2 rounded-md text-sm transition-colors"
                style={{
                  color: "var(--primary)",
                  border: "1px solid var(--secondary)",
                  backgroundColor: "transparent",
                }}
              >
                {t("theme.resetDefault")}
              </button>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
