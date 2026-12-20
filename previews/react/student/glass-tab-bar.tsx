// freedesignmd GlassTabBar, adapted from https://freedesignmd.com/r/glass-tab-bar.json
// MIT, Tammo Elsner. See liquid-glass.ts for the full notice.
// Flat surface, external composer fold, RTL and off-bar cancellation for 21.
import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import type { KeyboardEvent, ReactNode } from "react";
import { motion, useReducedMotion, type MotionValue } from "motion/react";
import { createVelocityTracker, useSpring } from "./liquid-glass";
import { dragOffset, slotAt, track, tabAxis } from "./tabMotion";

export type GlassTab = { id: string; label: string; icon: ReactNode };

export interface GlassTabBarProps {
  tabs: GlassTab[];
  value: string;
  onChange: (id: string) => void;
  compact: boolean;
  floating: boolean;
  fold: MotionValue<number>;
  expand: () => void;
  rtl: boolean;
  vertical?: boolean;
}

export function GlassTabBar({tabs, value, onChange, compact, floating, expand, fold, rtl, vertical = false}: GlassTabBarProps) {
  const reversed = rtl && !vertical;
  const reducedMotion = useReducedMotion();
  const live = useRef({onChange, compact, expand, tabs});
  live.current = {onChange, compact, expand, tabs};
  const [preview, setPreview] = useState<number | null>(null);
  const list = useRef<HTMLDivElement | null>(null);
  const lens = useRef<HTMLSpanElement | null>(null);
  const [dragging, setDragging] = useState(false);
  const active = Math.max(0, tabs.findIndex((t) => t.id === value));

  /* lens springs: x + width, with stretch from velocity */
  const paint = () => {
    const n = lens.current;
    if (!n) return;
    const v = reducedMotion ? 0 : lx.velocity;
    // A flat opaque lens needs less stretch near the outer edges than glass.
    const edge = Math.max(0, Math.min(lx.value, 2 * lw.value - lx.value));
    const stretch = Math.min(0.20, Math.abs(v) * 0.00027, edge / Math.max(1, lw.value));
    const along = (1 + stretch + lp.value * 0.1).toFixed(4);
    const across = (1 - stretch * 0.55 + lp.value * 0.1).toFixed(4);
    const offset = lx.value.toFixed(2);
    n.style.transform = vertical
      ? `translateY(${offset}px) scale(${across}, ${along})`
      : `translateX(${offset}px) scale(${along}, ${across})`;
    n.style[vertical ? 'width' : 'height'] = '';
    n.style[vertical ? 'height' : 'width'] = `${lw.value.toFixed(2)}px`;
  };
  const lx = useSpring(0, paint, { stiffness: 380, damping: 28 });
  const lw = useSpring(0, paint, { stiffness: 380, damping: 30 });
  const lp = useSpring(0, paint, { stiffness: 520, damping: 26 }); // press "lift"

  const measure = useCallback(
    (i: number) => {
      const l = list.current;
      const btn = l?.querySelectorAll<HTMLElement>("[role=tab]")[i];
      if (!l || !btn) return null;
      // The first hit area contracts into the book. Its grid slot stays full.
      const w = (vertical ? l.clientHeight : l.clientWidth) / 3;
      return { x: (reversed ? 2-i : i)*w, w };
    },
    [reversed, vertical],
  );

  const moveTo = useCallback(
    (i: number, instant = false) => {
      const m = measure(i);
      if (!m) return;
      if (instant || reducedMotion) {
        lx.set(m.x);
        lw.set(m.w);
      } else {
        lx.to(m.x);
        lw.to(m.w);
      }
    },
    [measure, reducedMotion, lx, lw],
  );

  const first = useRef(true);
  const orientation = useRef(vertical);
  useLayoutEffect(() => {
    // A folded selection changes its icon in place, without crossing the hidden rail.
    moveTo(active, first.current || orientation.current !== vertical || (floating && compact));
    orientation.current = vertical;
    first.current = false;
  }, [active, moveTo, floating, compact, vertical]);

  // keep the lens glued to its tab while the bar resizes (minimize/expand, viewport)
  useEffect(() => {
    const l = list.current;
    if (!l || typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(() => {
      if (!draggingRef.current) moveTo(activeRef.current, true);
    });
    ro.observe(l);
    return () => ro.disconnect();
  }, [moveTo]);
  const activeRef = useRef(active);
  activeRef.current = active;
  const draggingRef = useRef(false);

  /* scrub: drag across the bar, the lens follows the finger and snaps on release */
  useEffect(() => {
    const l = list.current;
    if (!l) return;
    const vt = createVelocityTracker();
    let startX = 0;
    let compactStart = false;
    let pressed = 0;
    let startLens = 0;
    let moved = false;
    let pid = -1;
    const nearest = (cx: number) => {
      const btns = Array.from(l.querySelectorAll<HTMLElement>("[role=tab]"));
      let best = 0, bd = Infinity;
      btns.forEach((_, i) => {
        const m = measure(i)!;
        const d = Math.abs(m.x + m.w / 2 - cx);
        if (d < bd) (bd = d), (best = i);
      });
      return best;
    };
    const down = (e: PointerEvent) => {
      if (e.button !== 0 || !e.isPrimary || pid !== -1) return;
      compactStart = live.current.compact;
      if (compactStart) live.current.expand();
      pid = e.pointerId;
      const {x,rect} = tabAxis(l.getBoundingClientRect(), e, vertical);
      startX = x;
      moved = false;
      vt.reset();
      vt.push(x, 0);
      // the lens lifts when you touch the selected tab
      const idx = compactStart && floating ? activeRef.current : nearest(x - rect.left);
      pressed = idx;
      startLens = idx === activeRef.current ? lx.value : measure(idx)?.x ?? lx.value;
      l.setPointerCapture(pid);
      setPreview(idx);
      moveTo(idx);
      if (!reducedMotion) lp.to(1);
    };
    const move = (e: PointerEvent) => {
      if (e.pointerId !== pid) return;
      const {rect, x: pointer} = tabAxis(l.getBoundingClientRect(), e, vertical);
      const dx = dragOffset({rect, start:startX, slot:reversed ? 2-pressed : pressed, compact:compactStart && !floating},pointer)*rect.width/3;
      if (!moved && Math.abs(dx) < 6) return;
      if (!moved) {
        moved = true;
        draggingRef.current = true;
        setDragging(true);
        if (!reducedMotion) lp.to(1);
      }
      vt.push(pointer, 0);
      const max = rect.width - lw.value;
      const x = track(compactStart && floating ? pointer - rect.left - lw.value / 2 : startLens + dx, max);
      lx.stiffness = 900;
      lx.damping = 50;
      if (reducedMotion) lx.set(x);
      else lx.to(x);
      const idx = nearest(x + lw.value / 2);
      const m = measure(idx);
      setPreview(idx);
      if (m && !reducedMotion) lw.to(m.w);
    };
    const up = (e: PointerEvent) => {
      if (e.pointerId !== pid) return;
      pid = -1;
      lp.to(0);
      setPreview(null);
      draggingRef.current = false;
      setDragging(false);
      lx.stiffness = 380;
      lx.damping = 28;
      const {rect, x: pointer, y: cross} = tabAxis(l.getBoundingClientRect(), e, vertical);
      const { onChange, tabs } = live.current;
      if (e.type !== "pointerup" || slotAt(rect, pointer, cross) === null) {
        moveTo(activeRef.current);
        if (compactStart) onChange(tabs[activeRef.current].id);
        return;
      }
      if (compactStart && floating && !moved) return;
      const { vx } = vt.get();
      const cx = pointer - rect.left;
      // Limit projection to the release target on a very fast short swipe.
      const projected = lx.value + lw.value / 2 + vx * 0.06;
      const idx = moved && !reducedMotion && Math.abs(projected-cx)<lw.value*.3
        ? nearest(projected) : nearest(cx);
      moveTo(idx);
      if (!(compactStart && idx === activeRef.current)) onChange(tabs[idx].id);
    };
    l.addEventListener("pointerdown", down);
    l.addEventListener("pointermove", move);
    l.addEventListener("pointerup", up);
    l.addEventListener("pointercancel", up);
    l.addEventListener("lostpointercapture", up);
    return () => {
      draggingRef.current = false;
      if(pid!==-1){
        lp.set(0);
        lx.stiffness = 380;
        lx.damping = 28;
        setPreview(null);
        setDragging(false);
      }
      l.removeEventListener("pointerdown", down);
      l.removeEventListener("pointermove", move);
      l.removeEventListener("pointerup", up);
      l.removeEventListener("pointercancel", up);
      l.removeEventListener("lostpointercapture", up);
    };
  }, [floating, reversed, vertical, measure, moveTo, reducedMotion, lx, lw, lp]);

  const onKey = (e: KeyboardEvent<HTMLDivElement>) => {
    if (compact) return;
    const n = tabs.length;
    const map: Record<string, number> = { [vertical ? "ArrowDown" : "ArrowRight"]: active + (reversed ? -1 : 1), [vertical ? "ArrowUp" : "ArrowLeft"]: active + (reversed ? 1 : -1), Home: 0, End: n - 1 };
    if (!(e.key in map)) return;
    e.preventDefault();
    const i = (map[e.key] + n) % n;
    onChange(tabs[i].id);
    list.current?.querySelectorAll<HTMLElement>("[role=tab]")[i]?.focus();
  };

  return (
    <motion.nav className="reader-nav fd-gtab" style={{"--fold":fold, "--slot":reversed?2-active:active} as import("motion/react").MotionStyle}
      data-holding={preview!==null || undefined}
      onContextMenu={e=>e.preventDefault()} onDragStart={e=>e.preventDefault()} onCopy={e=>e.preventDefault()}>
      <div ref={list} className={`fd-gtab-list${dragging ? " is-drag" : ""}`} role="tablist" aria-orientation={vertical ? "vertical" : "horizontal"} onKeyDown={onKey}>
        <span ref={lens} className="fd-gtab-lens tab-lens" aria-hidden="true" />
        {tabs.map((t, i) => (
          <button key={t.id} type="button" role="tab" id={`fd-gtab-${t.id}`}
            aria-selected={i === active} aria-label={t.label} inert={compact && i!==active}
            data-highlight={i===(preview??active)||undefined}
            tabIndex={i === active ? 0 : -1} className="fd-gtab-tab"
            onClick={e=>{if(e.detail===0)compact ? expand() : onChange(t.id)}}>
            {t.icon}
            <span className="fd-gtab-lbl">{t.label}</span>
          </button>
        ))}
      </div>
    </motion.nav>
  );
}
