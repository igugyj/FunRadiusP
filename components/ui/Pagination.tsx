"use client";

import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useLanguage } from "@/lib/i18n";

interface BasePaginationProps {
  currentPage: number;
  totalPages: number;
}

interface UrlPaginationProps extends BasePaginationProps {
  /** URL 模式：上一页/下一页用 Link，输入框跳转用 router.push */
  basePath: string;
  onPageChange?: never;
}

interface StatePaginationProps extends BasePaginationProps {
  /** 状态模式：页码变化交给调用方处理（如 useState 分页） */
  onPageChange: (page: number) => void;
  basePath?: never;
}

type PaginationProps = UrlPaginationProps | StatePaginationProps;

const controlClassName =
  "inline-flex items-center justify-center px-4 py-2 rounded-md border text-sm transition-colors";

export default function Pagination(props: PaginationProps) {
  const { currentPage, totalPages } = props;
  const { t } = useLanguage();
  const router = useRouter();
  const [inputValue, setInputValue] = useState(String(currentPage));
  const [isInvalid, setIsInvalid] = useState(false);
  // 记录已请求的目标页，避免 Enter 跳转后失焦再提交一次
  const lastRequestedPageRef = useRef<number | null>(null);

  const basePath = "basePath" in props ? props.basePath : undefined;
  const onPageChange =
    "onPageChange" in props ? props.onPageChange : undefined;

  // 当前页变化（路由跳转或父组件 state 更新）后同步输入框
  useEffect(() => {
    setInputValue(String(currentPage));
    setIsInvalid(false);
    lastRequestedPageRef.current = null;
  }, [currentPage]);

  if (totalPages <= 1) return null;

  const goToPage = (page: number) => {
    if (page === lastRequestedPageRef.current) return;
    lastRequestedPageRef.current = page;
    if (onPageChange) {
      onPageChange(page);
    } else if (basePath) {
      router.push(`${basePath}/${page}`);
    }
  };

  const parsePage = (value: string): number | null => {
    const trimmed = value.trim();
    if (!/^\d+$/.test(trimmed)) return null;
    const page = Number(trimmed);
    if (!Number.isInteger(page) || page < 1 || page > totalPages) {
      return null;
    }
    return page;
  };

  const commitInput = () => {
    const page = parsePage(inputValue);
    if (page === null) {
      setIsInvalid(true);
      return;
    }
    setIsInvalid(false);
    setInputValue(String(page));
    if (page !== currentPage) {
      goToPage(page);
    }
  };

  const handleInputChange = (value: string) => {
    // 只保留数字，非数字字符直接过滤
    setInputValue(value.replace(/\D/g, ""));
    setIsInvalid(false);
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.nativeEvent.isComposing) return;

    if (event.key === "Enter") {
      event.preventDefault();
      commitInput();
    } else if (event.key === "Escape") {
      setInputValue(String(currentPage));
      setIsInvalid(false);
    }
  };

  const handleBlur = () => {
    const page = parsePage(inputValue);
    if (page === null) {
      // 非法输入失焦后恢复为当前页
      setInputValue(String(currentPage));
      setIsInvalid(false);
      return;
    }
    setInputValue(String(page));
    if (page !== currentPage) {
      goToPage(page);
    }
  };

  const renderNavControl = (
    label: string,
    targetPage: number,
    disabled: boolean
  ) => {
    const style = {
      backgroundColor: "var(--background)",
      borderColor: "var(--primary)",
      color: "var(--text)",
      ...(disabled ? { opacity: 0.5, cursor: "not-allowed" } : {}),
    } as const;

    if (disabled) {
      return (
        <button
          type="button"
          disabled
          className={controlClassName}
          style={style}
        >
          {label}
        </button>
      );
    }

    if (onPageChange) {
      return (
        <button
          type="button"
          onClick={() => goToPage(targetPage)}
          className={`${controlClassName} hover:opacity-80`}
          style={style}
        >
          {label}
        </button>
      );
    }

    return (
      <Link
        href={`${basePath}/${targetPage}`}
        className={`${controlClassName} hover:opacity-80`}
        style={style}
      >
        {label}
      </Link>
    );
  };

  return (
    <div className="flex flex-wrap justify-center items-center gap-2 mt-8">
      {renderNavControl(t("pagination.prev"), currentPage - 1, currentPage <= 1)}

      <div className="inline-flex items-center gap-2">
        <input
          type="text"
          inputMode="numeric"
          pattern="[0-9]*"
          value={inputValue}
          onChange={(event) => handleInputChange(event.target.value)}
          onKeyDown={handleKeyDown}
          onBlur={handleBlur}
          aria-label={t("pagination.jumpToPage")}
          aria-invalid={isInvalid}
          title={
            isInvalid
              ? t("pagination.invalidPage", { total: totalPages })
              : undefined
          }
          className="w-14 px-2 py-2 text-center text-sm rounded-md border transition-colors focus:outline-none focus:ring-2 focus:ring-[var(--primary)]"
          style={{
            backgroundColor: "var(--background)",
            borderColor: isInvalid ? "#ef4444" : "var(--primary)",
            color: isInvalid ? "#ef4444" : "var(--text)",
          }}
        />
        <span className="text-sm" style={{ color: "var(--text)" }}>
          / {totalPages}
        </span>
        <button
          type="button"
          // 阻止点击时输入框先失焦，避免 blur 和 click 各提交一次
          onMouseDown={(event) => event.preventDefault()}
          onClick={commitInput}
          className="inline-flex items-center justify-center px-3 py-2 rounded-md border text-sm transition-colors hover:opacity-80"
          style={{
            backgroundColor: "var(--primary)",
            borderColor: "var(--primary)",
            color: "white",
          }}
        >
          {t("pagination.jump")}
        </button>
      </div>

      {renderNavControl(
        t("pagination.next"),
        currentPage + 1,
        currentPage >= totalPages
      )}
    </div>
  );
}
