import { useCallback, useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import { useLocation, useNavigate, useSearchParams } from "react-router";
import { useLingui } from "@lingui/react/macro";
import { ArrowCounterClockwise, MagnifyingGlassMinus, MagnifyingGlassPlus, X } from "@phosphor-icons/react";

const MIN_SCALE = 1;
const MAX_SCALE = 5;
const BUTTON_ZOOM_STEP = 1.6;
const DOUBLE_TAP_SCALE = 2.5;
const DOUBLE_TAP_MS = 300;
/** A press that moves less than this is a tap, not a pan. */
const TAP_SLOP_PX = 8;
const VIEWER_PARAM = "view";

interface Transform {
  scale: number;
  x: number;
  y: number;
}

/**
 * Opens a viewer through the URL (`?view=<id>`), so the phone's back button or gesture closes it
 * instead of leaving the page, as users expect from a full-screen view in an installed app.
 */
export function useImageViewer(id: string): { isOpen: boolean; open: () => void; close: () => void } {
  const [params, setParams] = useSearchParams();
  const location = useLocation();
  const navigate = useNavigate();
  const isOpen = params.get(VIEWER_PARAM) === id;
  const open = useCallback(() => {
    const next = new URLSearchParams(params);
    next.set(VIEWER_PARAM, id);
    setParams(next, { preventScrollReset: true, state: { viewerOpenedInApp: true } });
  }, [id, params, setParams]);
  const close = useCallback(() => {
    // Opened from the page: going back removes the entry we added. Opened from a shared link:
    // there is no such entry, so drop the parameter instead of leaving the site.
    if ((location.state as { viewerOpenedInApp?: boolean } | null)?.viewerOpenedInApp) {
      navigate(-1);
    } else {
      const next = new URLSearchParams(params);
      next.delete(VIEWER_PARAM);
      setParams(next, { replace: true, preventScrollReset: true });
    }
  }, [location.state, navigate, params, setParams]);
  return { isOpen, open, close };
}

interface ImageViewerProps {
  src: string;
  alt: string;
  onClose: () => void;
}

/**
 * Full-screen image viewer with pinch-to-zoom, wheel zoom, double tap and drag to pan.
 * The transform is written straight to the image style during gestures: no React re-render per
 * pointer move, so it stays smooth on phones.
 */
export function ImageViewer({ src, alt, onClose }: ImageViewerProps) {
  const { t } = useLingui();
  const stageRef = useRef<HTMLDivElement>(null);
  const imageRef = useRef<HTMLImageElement>(null);
  const transform = useRef<Transform>({ scale: 1, x: 0, y: 0 });
  const pointers = useRef(new Map<number, { x: number; y: number }>());
  const gesture = useRef({ moved: 0, lastTap: 0, pinchDistance: 0, pinchCenter: { x: 0, y: 0 } });
  const [zoomed, setZoomed] = useState(false);

  /** Keeps the image covering the stage when zoomed, centred when smaller than the stage. */
  const clamp = (next: Transform): Transform => {
    const stage = stageRef.current;
    const image = imageRef.current;
    const scale = Math.min(MAX_SCALE, Math.max(MIN_SCALE, next.scale));
    if (!stage || !image) return { ...next, scale };
    const limitX = Math.max(0, (image.offsetWidth * scale - stage.clientWidth) / 2);
    const limitY = Math.max(0, (image.offsetHeight * scale - stage.clientHeight) / 2);
    return {
      scale,
      x: Math.min(limitX, Math.max(-limitX, next.x)),
      y: Math.min(limitY, Math.max(-limitY, next.y)),
    };
  };

  const apply = (next: Transform, animate: boolean) => {
    transform.current = next;
    const image = imageRef.current;
    if (!image) return;
    // Animated only for discrete actions (buttons, double tap); gestures follow the finger 1:1.
    image.style.transition = animate ? "transform 200ms var(--ease-out)" : "none";
    image.style.transform = `translate3d(${next.x}px, ${next.y}px, 0) scale(${next.scale})`;
    setZoomed(next.scale > 1.01);
  };

  /** Zooms by `factor` keeping the point under (clientX, clientY) in place. */
  const zoomAt = (factor: number, clientX: number, clientY: number, animate: boolean) => {
    const stage = stageRef.current;
    if (!stage) return;
    const rect = stage.getBoundingClientRect();
    const pointX = clientX - rect.left - rect.width / 2;
    const pointY = clientY - rect.top - rect.height / 2;
    const current = transform.current;
    const scale = Math.min(MAX_SCALE, Math.max(MIN_SCALE, current.scale * factor));
    const ratio = scale / current.scale;
    apply(
      clamp({ scale, x: pointX - (pointX - current.x) * ratio, y: pointY - (pointY - current.y) * ratio }),
      animate,
    );
  };

  const zoomFromCenter = (factor: number) => {
    const rect = stageRef.current?.getBoundingClientRect();
    if (rect) zoomAt(factor, rect.left + rect.width / 2, rect.top + rect.height / 2, true);
  };

  const reset = () => apply({ scale: 1, x: 0, y: 0 }, true);

  useEffect(() => {
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
      if (event.key === "+" || event.key === "=") zoomFromCenter(BUTTON_ZOOM_STEP);
      if (event.key === "-") zoomFromCenter(1 / BUTTON_ZOOM_STEP);
      if (event.key === "0") reset();
    };
    window.addEventListener("keydown", onKeyDown);
    // Wheel listener must be non-passive to stop the page from scrolling behind the viewer.
    const stage = stageRef.current;
    const onWheel = (event: WheelEvent) => {
      event.preventDefault();
      zoomAt(Math.exp(-event.deltaY * 0.0025), event.clientX, event.clientY, false);
    };
    stage?.addEventListener("wheel", onWheel, { passive: false });
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", onKeyDown);
      stage?.removeEventListener("wheel", onWheel);
    };
    // The handlers only read refs, so they are bound once per viewer.
  }, [onClose]);

  const pinchState = () => {
    const [a, b] = [...pointers.current.values()];
    if (!a || !b) return null;
    return { distance: Math.hypot(a.x - b.x, a.y - b.y), center: { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 } };
  };

  const onPointerDown = (event: ReactPointerEvent) => {
    event.currentTarget.setPointerCapture(event.pointerId);
    pointers.current.set(event.pointerId, { x: event.clientX, y: event.clientY });
    if (pointers.current.size === 1) gesture.current.moved = 0;
    const pinch = pinchState();
    if (pinch) {
      gesture.current.pinchDistance = pinch.distance;
      gesture.current.pinchCenter = pinch.center;
    }
  };

  const onPointerMove = (event: ReactPointerEvent) => {
    const previous = pointers.current.get(event.pointerId);
    if (!previous) return;
    pointers.current.set(event.pointerId, { x: event.clientX, y: event.clientY });
    const pinch = pinchState();
    if (pinch) {
      const { pinchDistance, pinchCenter } = gesture.current;
      gesture.current.moved += TAP_SLOP_PX;
      if (pinchDistance > 0) zoomAt(pinch.distance / pinchDistance, pinch.center.x, pinch.center.y, false);
      const current = transform.current;
      const panX = pinch.center.x - pinchCenter.x;
      const panY = pinch.center.y - pinchCenter.y;
      apply(clamp({ ...current, x: current.x + panX, y: current.y + panY }), false);
      gesture.current.pinchDistance = pinch.distance;
      gesture.current.pinchCenter = pinch.center;
      return;
    }
    const dx = event.clientX - previous.x;
    const dy = event.clientY - previous.y;
    gesture.current.moved += Math.abs(dx) + Math.abs(dy);
    const current = transform.current;
    if (current.scale > 1) apply(clamp({ ...current, x: current.x + dx, y: current.y + dy }), false);
  };

  const onPointerUp = (event: ReactPointerEvent) => {
    pointers.current.delete(event.pointerId);
    if (pointers.current.size > 0) return;
    if (gesture.current.moved > TAP_SLOP_PX) return;
    // Double tap (or double click) toggles between fitted and zoomed in on the tapped point.
    const now = performance.now();
    if (now - gesture.current.lastTap < DOUBLE_TAP_MS) {
      gesture.current.lastTap = 0;
      if (transform.current.scale > 1.01) reset();
      else zoomAt(DOUBLE_TAP_SCALE, event.clientX, event.clientY, true);
    } else {
      gesture.current.lastTap = now;
    }
  };

  const onPointerCancel = (event: ReactPointerEvent) => {
    pointers.current.delete(event.pointerId);
  };

  const toolButton =
    "pressable grid size-11 place-items-center rounded-full bg-black/55 text-white backdrop-blur hover:bg-black/70";

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={alt}
      className="fixed inset-0 z-50 bg-black transition-opacity duration-200 ease-[var(--ease-out)] starting:opacity-0"
    >
      <div
        ref={stageRef}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerCancel}
        className={`absolute inset-0 flex touch-none items-center justify-center overflow-hidden select-none ${
          zoomed ? "cursor-grab active:cursor-grabbing" : "cursor-zoom-in"
        }`}
      >
        <img
          ref={imageRef}
          src={src}
          alt={alt}
          draggable={false}
          className="max-h-full max-w-full object-contain will-change-transform"
        />
      </div>

      <div className="pointer-events-none absolute inset-x-0 top-0 flex items-start justify-between gap-3 p-3 pt-[max(0.75rem,env(safe-area-inset-top))]">
        <p className="pointer-events-auto truncate rounded-full bg-black/55 px-3.5 py-2 text-sm text-white backdrop-blur">
          {alt}
        </p>
        <button
          type="button"
          onClick={onClose}
          aria-label={t`Close`}
          className={`pointer-events-auto shrink-0 ${toolButton}`}
        >
          <X size={22} />
        </button>
      </div>

      <div className="absolute inset-x-0 bottom-0 flex justify-center gap-2 p-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
        <button
          type="button"
          onClick={() => zoomFromCenter(1 / BUTTON_ZOOM_STEP)}
          aria-label={t`Zoom out`}
          className={toolButton}
        >
          <MagnifyingGlassMinus size={22} />
        </button>
        <button type="button" onClick={reset} aria-label={t`Fit to screen`} className={toolButton} disabled={!zoomed}>
          <ArrowCounterClockwise size={22} className={zoomed ? "" : "opacity-40"} />
        </button>
        <button type="button" onClick={() => zoomFromCenter(BUTTON_ZOOM_STEP)} aria-label={t`Zoom in`} className={toolButton}>
          <MagnifyingGlassPlus size={22} />
        </button>
      </div>
    </div>
  );
}
