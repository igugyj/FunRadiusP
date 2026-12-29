"use client";

import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
} from "react";
import { createPortal } from "react-dom";
import { usePathname } from "next/navigation";

type Placement = "top" | "bottom";

interface ActiveNote {
  trigger: HTMLElement;
  html: string;
  pinned: boolean;
}

interface PopoverPosition {
  top: number;
  left: number;
  placement: Placement;
  arrowLeft: number;
}

const HOVER_OPEN_DELAY = 120;
const HOVER_CLOSE_DELAY = 160;
const VIEWPORT_MARGIN = 12;
const POPOVER_GAP = 10;

function getNoteHtml(trigger: HTMLElement): string | null {
  const anchor = trigger.closest("[data-note-anchor]");
  const template = anchor?.querySelector<HTMLTemplateElement>(
    "template[data-note-content]",
  );
  return template ? template.innerHTML : null;
}

export default function NotePopoverLayer() {
  const [active, setActive] = useState<ActiveNote | null>(null);
  const [position, setPosition] = useState<PopoverPosition | null>(null);
  const activeRef = useRef<ActiveNote | null>(null);
  const popoverRef = useRef<HTMLDivElement>(null);
  const hoverOpenTimerRef = useRef<number | null>(null);
  const closeTimerRef = useRef<number | null>(null);
  const suppressFocusOpenRef = useRef(false);
  const pathname = usePathname();

  const clearHoverOpenTimer = useCallback(() => {
    if (hoverOpenTimerRef.current !== null) {
      window.clearTimeout(hoverOpenTimerRef.current);
      hoverOpenTimerRef.current = null;
    }
  }, []);

  const clearCloseTimer = useCallback(() => {
    if (closeTimerRef.current !== null) {
      window.clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
  }, []);

  const updateActiveNote = useCallback((next: ActiveNote | null) => {
    const previous = activeRef.current;

    if (previous && (!next || previous.trigger !== next.trigger)) {
      previous.trigger.setAttribute("aria-expanded", "false");
    }
    if (next) {
      next.trigger.setAttribute("aria-expanded", "true");
    }

    activeRef.current = next;

    if (!next) {
      setActive(null);
      setPosition(null);
      return;
    }

    if (!previous || previous.trigger !== next.trigger) {
      setPosition(null);
    }
    setActive(next);
  }, []);

  const closeNote = useCallback(
    (restoreFocus = false) => {
      const current = activeRef.current;
      if (!current) return;

      clearHoverOpenTimer();
      clearCloseTimer();
      updateActiveNote(null);

      if (restoreFocus) {
        suppressFocusOpenRef.current = true;
        current.trigger.focus({ preventScroll: true });
        window.setTimeout(() => {
          suppressFocusOpenRef.current = false;
        }, 0);
      }
    },
    [clearCloseTimer, clearHoverOpenTimer, updateActiveNote],
  );

  const openNote = useCallback(
    (trigger: HTMLElement, pinned: boolean) => {
      const html = getNoteHtml(trigger);
      if (html === null) return;

      clearCloseTimer();
      clearHoverOpenTimer();

      const current = activeRef.current;
      if (current && current.trigger === trigger) {
        if (current.pinned !== pinned || current.html !== html) {
          updateActiveNote({ ...current, html, pinned });
        }
        return;
      }

      updateActiveNote({ trigger, html, pinned });
    },
    [clearCloseTimer, clearHoverOpenTimer, updateActiveNote],
  );

  const scheduleHoverOpen = useCallback(
    (trigger: HTMLElement) => {
      clearHoverOpenTimer();
      const current = activeRef.current;
      if (current?.pinned || current?.trigger === trigger) return;

      hoverOpenTimerRef.current = window.setTimeout(() => {
        hoverOpenTimerRef.current = null;
        if (activeRef.current?.pinned) return;
        openNote(trigger, false);
      }, HOVER_OPEN_DELAY);
    },
    [clearHoverOpenTimer, openNote],
  );

  const scheduleClose = useCallback(() => {
    clearCloseTimer();
    const current = activeRef.current;
    if (!current || current.pinned) return;

    closeTimerRef.current = window.setTimeout(() => {
      closeTimerRef.current = null;
      const latest = activeRef.current;
      if (latest && !latest.pinned) {
        closeNote();
      }
    }, HOVER_CLOSE_DELAY);
  }, [clearCloseTimer, closeNote]);

  const calculatePosition = useCallback(() => {
    const current = activeRef.current;
    const popover = popoverRef.current;
    if (!current || !popover) return;

    if (!current.trigger.isConnected) {
      closeNote();
      return;
    }

    const triggerRect = current.trigger.getBoundingClientRect();
    const viewportWidth = window.innerWidth;
    const viewportHeight = window.innerHeight;

    if (triggerRect.bottom < 0 || triggerRect.top > viewportHeight) {
      closeNote();
      return;
    }

    const popoverRect = popover.getBoundingClientRect();
    const topSpace = triggerRect.top;
    const bottomSpace = viewportHeight - triggerRect.bottom;
    const neededSpace = popoverRect.height + POPOVER_GAP + VIEWPORT_MARGIN;
    const placement: Placement =
      topSpace >= neededSpace || topSpace >= bottomSpace ? "top" : "bottom";

    let top =
      placement === "top"
        ? triggerRect.top - popoverRect.height - POPOVER_GAP
        : triggerRect.bottom + POPOVER_GAP;
    top = Math.max(
      VIEWPORT_MARGIN,
      Math.min(top, viewportHeight - popoverRect.height - VIEWPORT_MARGIN),
    );

    let left =
      triggerRect.left +
      triggerRect.width / 2 -
      popoverRect.width / 2;
    left = Math.max(
      VIEWPORT_MARGIN,
      Math.min(left, viewportWidth - popoverRect.width - VIEWPORT_MARGIN),
    );

    const anchorCenter = triggerRect.left + triggerRect.width / 2;
    const arrowLeft = Math.max(
      14,
      Math.min(anchorCenter - left, popoverRect.width - 14),
    );

    setPosition((previous) => {
      if (
        previous &&
        previous.placement === placement &&
        Math.abs(previous.top - top) < 0.5 &&
        Math.abs(previous.left - left) < 0.5 &&
        Math.abs(previous.arrowLeft - arrowLeft) < 0.5
      ) {
        return previous;
      }
      return { top, left, placement, arrowLeft };
    });
  }, [closeNote]);

  useLayoutEffect(() => {
    if (!active) return;
    calculatePosition();
  }, [active, calculatePosition]);

  useEffect(() => {
    closeNote();
  }, [pathname, closeNote]);

  useEffect(() => {
    const handlePointerOver = (event: PointerEvent) => {
      if (event.pointerType !== "mouse") return;
      const target = event.target instanceof Element ? event.target : null;
      if (!target) return;

      const trigger = target.closest<HTMLElement>("[data-note-trigger]");
      if (trigger) {
        clearCloseTimer();
        scheduleHoverOpen(trigger);
        return;
      }

      if (target.closest("[data-note-popover]")) {
        clearCloseTimer();
      }
    };

    const handlePointerOut = (event: PointerEvent) => {
      if (event.pointerType !== "mouse") return;
      const target = event.target instanceof Element ? event.target : null;
      if (!target) return;

      const trigger = target.closest<HTMLElement>("[data-note-trigger]");
      const popover = target.closest<HTMLElement>("[data-note-popover]");
      if (!trigger && !popover) return;

      if (trigger) {
        clearHoverOpenTimer();
      }

      const related =
        event.relatedTarget instanceof Node ? event.relatedTarget : null;
      const movingToPopover =
        related !== null &&
        popoverRef.current !== null &&
        popoverRef.current.contains(related);
      const movingToTrigger =
        related !== null &&
        (related instanceof Element
          ? related.closest("[data-note-trigger]") !== null
          : false);

      if (movingToPopover || movingToTrigger) {
        clearCloseTimer();
        return;
      }

      if (activeRef.current && !activeRef.current.pinned) {
        scheduleClose();
      }
    };

    const handleClick = (event: MouseEvent) => {
      const target = event.target instanceof Element ? event.target : null;
      if (!target) return;

      const trigger = target.closest<HTMLElement>("[data-note-trigger]");
      if (trigger) {
        // 阻止卡片点击跳转等交互，注释徽章只负责开关浮层
        event.preventDefault();
        event.stopPropagation();
        clearHoverOpenTimer();
        clearCloseTimer();

        const current = activeRef.current;
        if (current?.trigger === trigger) {
          if (current.pinned) {
            closeNote();
          } else {
            openNote(trigger, true);
          }
        } else {
          openNote(trigger, true);
        }
        return;
      }

      if (popoverRef.current?.contains(target)) {
        return;
      }

      if (activeRef.current) {
        closeNote();
      }
    };

    const handleFocusIn = (event: FocusEvent) => {
      const target = event.target instanceof Element ? event.target : null;
      if (!target) return;

      if (target.closest("[data-note-popover]")) {
        clearCloseTimer();
        return;
      }

      const trigger = target.closest<HTMLElement>("[data-note-trigger]");
      if (!trigger || suppressFocusOpenRef.current) return;

      clearHoverOpenTimer();
      clearCloseTimer();

      const current = activeRef.current;
      if (current?.pinned || current?.trigger === trigger) return;
      openNote(trigger, false);
    };

    const handleFocusOut = (event: FocusEvent) => {
      const target = event.target instanceof Element ? event.target : null;
      if (!target) return;

      const trigger = target.closest<HTMLElement>("[data-note-trigger]");
      const popover = target.closest<HTMLElement>("[data-note-popover]");
      if (!trigger && !popover) return;

      const related =
        event.relatedTarget instanceof Node ? event.relatedTarget : null;
      if (related) {
        const movingToPopover =
          popoverRef.current !== null &&
          popoverRef.current.contains(related);
        const movingToTrigger =
          related instanceof Element &&
          related.closest("[data-note-trigger]") !== null;
        if (movingToPopover || movingToTrigger) {
          clearCloseTimer();
          return;
        }
      }

      if (activeRef.current && !activeRef.current.pinned) {
        scheduleClose();
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape" || !activeRef.current) return;
      event.preventDefault();
      event.stopPropagation();
      closeNote(true);
    };

    document.addEventListener("pointerover", handlePointerOver);
    document.addEventListener("pointerout", handlePointerOut);
    document.addEventListener("click", handleClick, true);
    document.addEventListener("focusin", handleFocusIn);
    document.addEventListener("focusout", handleFocusOut);
    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.removeEventListener("pointerover", handlePointerOver);
      document.removeEventListener("pointerout", handlePointerOut);
      document.removeEventListener("click", handleClick, true);
      document.removeEventListener("focusin", handleFocusIn);
      document.removeEventListener("focusout", handleFocusOut);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [
    clearCloseTimer,
    clearHoverOpenTimer,
    closeNote,
    openNote,
    scheduleClose,
    scheduleHoverOpen,
  ]);

  useEffect(() => {
    if (!active) return;

    let frameId: number | null = null;
    const schedulePositionUpdate = () => {
      if (frameId !== null) return;
      frameId = window.requestAnimationFrame(() => {
        frameId = null;
        calculatePosition();
      });
    };

    window.addEventListener("scroll", schedulePositionUpdate, true);
    window.addEventListener("resize", schedulePositionUpdate);

    const popover = popoverRef.current;
    let resizeObserver: ResizeObserver | null = null;
    if (popover && typeof ResizeObserver !== "undefined") {
      resizeObserver = new ResizeObserver(schedulePositionUpdate);
      resizeObserver.observe(popover);
    }

    return () => {
      window.removeEventListener("scroll", schedulePositionUpdate, true);
      window.removeEventListener("resize", schedulePositionUpdate);
      resizeObserver?.disconnect();
      if (frameId !== null) {
        window.cancelAnimationFrame(frameId);
      }
    };
  }, [active, calculatePosition]);

  useEffect(() => {
    return () => {
      clearHoverOpenTimer();
      clearCloseTimer();
    };
  }, [clearCloseTimer, clearHoverOpenTimer]);

  if (!active || typeof document === "undefined") return null;

  const popoverStyle = {
    top: position?.top ?? 0,
    left: position?.left ?? 0,
    "--note-arrow-left": `${position?.arrowLeft ?? 0}px`,
  } as CSSProperties;

  return createPortal(
    <div
      ref={popoverRef}
      id="note-popover"
      className="note-popover"
      data-note-popover=""
      data-placement={position?.placement ?? "top"}
      data-ready={position ? "true" : "false"}
      role="dialog"
      aria-label="注释内容"
      style={popoverStyle}
    >
      <div
        className="note-popover__content"
        dangerouslySetInnerHTML={{ __html: active.html }}
      />
    </div>,
    document.body,
  );
}
