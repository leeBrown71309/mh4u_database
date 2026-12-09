import { useEffect, useState, type RefObject } from "react";
import { useLingui } from "@lingui/react/macro";
import { ArrowUp } from "@phosphor-icons/react";

/** Scrolled distance after which the button shows: about one screen. */
const SHOW_AFTER_PX = 800;

function scrollBehavior(): ScrollBehavior {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth";
}

/**
 * Floating "back to top" button, shown once the user has scrolled far. It watches the page and,
 * when given, a panel that scrolls on its own (the results column on wide screens), and brings
 * back to the top whichever of the two is scrolled.
 */
export function ScrollTopButton({ panelRef }: { panelRef?: RefObject<HTMLElement | null> }) {
  const { t } = useLingui();
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const panel = panelRef?.current ?? null;
    // Only a boolean is stored, so scrolling re-renders nothing until the threshold is crossed.
    const update = () => setVisible(window.scrollY > SHOW_AFTER_PX || (panel?.scrollTop ?? 0) > SHOW_AFTER_PX);
    update();
    window.addEventListener("scroll", update, { passive: true });
    panel?.addEventListener("scroll", update, { passive: true });
    return () => {
      window.removeEventListener("scroll", update);
      panel?.removeEventListener("scroll", update);
    };
  }, [panelRef]);

  const scrollToTop = () => {
    const behavior = scrollBehavior();
    const panel = panelRef?.current;
    if (panel && panel.scrollTop > 0) panel.scrollTo({ top: 0, behavior });
    if (window.scrollY > 0) window.scrollTo({ top: 0, behavior });
  };

  return (
    <button
      type="button"
      onClick={scrollToTop}
      aria-label={t`Back to top`}
      title={t`Back to top`}
      aria-hidden={!visible}
      tabIndex={visible ? 0 : -1}
      // Not `pressable`: its own transition would override the fade below.
      className={`fixed right-4 bottom-[calc(5rem+env(safe-area-inset-bottom))] z-30 grid size-12 place-items-center rounded-full border border-line bg-surface text-fg shadow-[var(--shadow-pop)] transition-[opacity,translate,scale,border-color] duration-200 ease-[var(--ease-out)] hover:border-faint active:scale-[0.97] lg:right-8 lg:bottom-8 ${
        visible ? "opacity-100" : "pointer-events-none translate-y-2 scale-95 opacity-0"
      }`}
    >
      <ArrowUp size={20} weight="bold" />
    </button>
  );
}
