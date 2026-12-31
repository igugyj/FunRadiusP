"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import VisitorGreeting from "../widgets/VisitorGreeting";
import ChinaAccessNotice from "./ChinaAccessNotice";
import { useLanguage } from "@/lib/i18n";

// 拉丁文字按词拆分避免单词中间换行，中日文逐字拆分，标点跟随前一个词
const GREETING_UNIT_PATTERN =
  /\s+|[\u3040-\u30ff\u3400-\u9fff\uf900-\ufaff]|[^\s\u3040-\u30ff\u3400-\u9fff\uf900-\ufaff]+/g;
const PUNCTUATION_UNIT_PATTERN =
  /^[，。！？、；：,.!?;:」』）】》]+$/;

function tokenizeGreeting(text: string): { text: string; start: number }[] {
  const units = text.match(GREETING_UNIT_PATTERN) ?? [text];
  const tokens: string[] = [];

  for (const unit of units) {
    if (PUNCTUATION_UNIT_PATTERN.test(unit) && tokens.length > 0) {
      const separator = /^\s+$/.test(tokens[tokens.length - 1])
        ? tokens.pop()!
        : "";
      const previous = tokens.pop();
      tokens.push(previous !== undefined ? previous + separator + unit : separator + unit);
      continue;
    }
    tokens.push(unit);
  }

  let start = 0;
  return tokens.map((token) => {
    const entry = { text: token, start };
    start += Array.from(token).length;
    return entry;
  });
}

export default function HomeHero() {
  const { t, language } = useLanguage();

  const getTimeGreeting = useCallback(() => {
    const hour = new Date().getHours();
    if (hour < 6) return t("home.greetingNight");
    if (hour < 12) return t("home.greetingMorning");
    if (hour < 18) return t("home.greetingAfternoon");
    return t("home.greetingEvening");
  }, [t]);

  const getGreeting = useCallback(
    (festivalId: string | null) => {
      if (festivalId) {
        const key = `home.festivals.${festivalId}`;
        const festivalText = t(key);
        if (festivalText && festivalText !== key) return festivalText;
      }
      return getTimeGreeting();
    },
    [t, getTimeGreeting],
  );

  const [festivalId, setFestivalId] = useState<string | null>(null);
  const [greeting, setGreeting] = useState(() => getTimeGreeting());
  const [animatedChars, setAnimatedChars] = useState<Set<number>>(new Set());
  const animationRef = useRef<number | null>(null);

  // 检测当前日期是否处于节日窗口内，并在本地零点后重新检测
  useEffect(() => {
    let cancelled = false;
    let timer: number | undefined;

    const checkFestival = async () => {
      const { getActiveFestival } = await import("@/lib/festivals");
      if (cancelled) return;
      setFestivalId(getActiveFestival());
    };

    const scheduleNextCheck = () => {
      const now = new Date();
      const nextMidnight = new Date(
        now.getFullYear(),
        now.getMonth(),
        now.getDate() + 1,
        0,
        0,
        5,
      );
      timer = window.setTimeout(async () => {
        await checkFestival();
        if (!cancelled) scheduleNextCheck();
      }, nextMidnight.getTime() - now.getTime());
    };

    checkFestival();
    scheduleNextCheck();

    return () => {
      cancelled = true;
      if (timer !== undefined) window.clearTimeout(timer);
    };
  }, []);

  useEffect(() => {
    setGreeting(getGreeting(festivalId));
    setAnimatedChars(new Set());
  }, [language, t, festivalId, getGreeting]);

  useEffect(() => {
    const interval = setInterval(() => {
      setGreeting(getGreeting(festivalId));
      setAnimatedChars(new Set());
    }, 3600000);
    return () => clearInterval(interval);
  }, [festivalId, getGreeting]);

  useEffect(() => {
    const startAnimation = () => {
      let index = 0;
      const chars = Array.from(greeting).length;
      const newAnimatedChars = new Set<number>();

      const animate = () => {
        if (index < chars) {
          newAnimatedChars.add(index);
          setAnimatedChars(new Set(newAnimatedChars));
          index++;
        } else if (index < chars + 10) {
          index++;
        } else {
          index = 0;
          newAnimatedChars.clear();
          setAnimatedChars(new Set());
        }
        animationRef.current = window.setTimeout(animate, 150);
      };

      animate();
    };

    startAnimation();

    return () => {
      if (animationRef.current) {
        clearTimeout(animationRef.current);
      }
    };
  }, [greeting]);

  return (
    <div
      id="home-page"
      className="flex flex-col items-center justify-center min-h-[60vh]"
    >
      <h1 className="mb-4 max-w-2xl px-6 text-center text-2xl font-bold leading-snug text-primary text-balance sm:text-3xl md:text-4xl">
        {tokenizeGreeting(greeting).map((token) => (
          <span
            key={token.start}
            className="inline-block"
            style={{ whiteSpace: "pre" }}
          >
            {Array.from(token.text).map((char, offset) => {
              const index = token.start + offset;
              return (
                <span
                  key={offset}
                  className="inline-block"
                  style={{
                    whiteSpace: "pre",
                    animationName: animatedChars.has(index) ? "bounce" : "none",
                    animationDuration: "0.6s",
                    animationTimingFunction: "ease-out",
                    animationFillMode: "forwards",
                  }}
                >
                  {char}
                </span>
              );
            })}
          </span>
        ))}
      </h1>
      <VisitorGreeting />
      <p className="text-lg text-center mb-6 max-w-2xl">
        {t("home.welcome")}
      </p>
      <ChinaAccessNotice />
    </div>
  );
}
