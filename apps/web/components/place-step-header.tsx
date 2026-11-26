"use client";

import Image from "next/image";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useId, useRef, useState } from "react";

import type { WebLanguage } from "@/lib/language";

import { LanguageSwitcher } from "./language-switcher";

const copy = {
  ar: {
    menu: "القائمة",
    hotline: "الخط الساخن",
    order: "اطلب الآن",
    home: "الرئيسية",
    nav: "التنقل",
    openNav: "فتح القائمة",
    closeNav: "إغلاق القائمة",
  },
  en: {
    menu: "Menu",
    hotline: "Hotline",
    order: "Order now",
    home: "Home",
    nav: "Main",
    openNav: "Open navigation",
    closeNav: "Close navigation",
  },
} as const;

/** Matches the CSS breakpoint where the inline navbar takes over from the phone panel. */
const DESKTOP_QUERY = "(min-width: 45rem)";

type PlaceStepHeaderProps = {
  language: WebLanguage;
  onLogoClick: () => void;
  /** Shows "Order now" when given. */
  onOrder?: () => void;
  variant?: "solid" | "overlay";
};

export function PlaceStepHeader({ language, onLogoClick, onOrder, variant = "solid" }: PlaceStepHeaderProps) {
  const text = copy[language];
  const router = useRouter();
  const onMenuPage = usePathname() === "/menu";

  // Menu is always in the bar; on the menu page itself it just goes back to the top.
  function openMenu() {
    if (onMenuPage) {
      window.scrollTo({ top: 0, behavior: "smooth" });
    } else {
      router.push("/menu");
    }
  }
  const panelId = useId();
  const [open, setOpen] = useState(false);
  const headerRef = useRef<HTMLElement>(null);
  const toggleRef = useRef<HTMLButtonElement>(null);

  // While the phone panel is open: Esc and outside taps close it, and growing to desktop width resets it.
  useEffect(() => {
    if (!open) return;
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setOpen(false);
        toggleRef.current?.focus();
      }
    }
    function onPointerDown(event: PointerEvent) {
      if (!headerRef.current?.contains(event.target as Node)) setOpen(false);
    }
    const desktop = window.matchMedia(DESKTOP_QUERY);
    function onDesktopChange(event: MediaQueryListEvent) {
      if (event.matches) setOpen(false);
    }
    document.addEventListener("keydown", onKeyDown);
    document.addEventListener("pointerdown", onPointerDown);
    desktop.addEventListener("change", onDesktopChange);
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.removeEventListener("pointerdown", onPointerDown);
      desktop.removeEventListener("change", onDesktopChange);
    };
  }, [open]);

  function run(action?: () => void) {
    setOpen(false);
    action?.();
  }

  return (
    <header
      ref={headerRef}
      className={`site-header site-header--${variant} place-step-header${open ? " site-header--open" : ""}`}
    >
      <button type="button" className="site-header__logo place-step-header__logo" onClick={() => run(onLogoClick)} aria-label={text.home}>
        <Image
          className="place-step-header__logo-image"
          src="/logo-maharaja-man.png"
          alt="Maharaja"
          width={418}
          height={512}
          priority
          unoptimized
        />
      </button>

      <div className="site-header__end">
        <div id={panelId} className="site-header__panel">
          <nav className="site-header__nav" aria-label={text.nav}>
            <button
              type="button"
              className={onMenuPage ? "site-header__link site-header__link--current" : "site-header__link"}
              aria-current={onMenuPage ? "page" : undefined}
              onClick={() => run(openMenu)}
            >
              {text.menu}
            </button>
            <a className="site-header__link" href="tel:16396" onClick={() => setOpen(false)}>
              <span className="site-header__link-label">{text.hotline}</span>
              <span className="site-header__hotline" lang="en" dir="ltr">16396</span>
            </a>
          </nav>
          {onOrder ? (
            <button type="button" className="site-header__order" onClick={() => run(onOrder)}>
              {text.order}
            </button>
          ) : null}
        </div>
        <LanguageSwitcher language={language} />
        <button
          ref={toggleRef}
          type="button"
          className="site-header__toggle"
          aria-expanded={open}
          aria-controls={panelId}
          aria-label={open ? text.closeNav : text.openNav}
          onClick={() => setOpen((value) => !value)}
        >
          <span className="site-header__toggle-bar" aria-hidden="true" />
          <span className="site-header__toggle-bar" aria-hidden="true" />
        </button>
      </div>
    </header>
  );
}
