"use client";

import { animate, inView } from "motion";
import { AnimatePresence } from "motion/react";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";

import { BRANCHES } from "@/lib/branches";
import type { WebLanguage } from "@/lib/language";
import { MENU_CATEGORIES, MENU_DISHES, type MenuCategoryId, type MenuDish, type SpiceOptionId } from "@/lib/menu-data";
import { prefersReducedMotion } from "@/lib/micro";
import { ORDER_SESSION_UPDATED_EVENT, addOrderLine, readOrderSession, writeOrderSession } from "@/lib/order-session";

import { useCartSheet } from "./cart-sheet-provider";
import { DishSheet } from "./dish-sheet";
import { MenuDishRow } from "./menu-dish-row";
import { PlaceStepHeader } from "./place-step-header";
import { SiteFooter } from "./site-footer";

const copy = {
  ar: {
    eyebrow: "مطبخ هندي · القاهرة والإسكندرية",
    title: "القائمة",
    lede: "توابل محمّصة يومياً، تندور على الفحم، وأطباق اتعملت على مهل.",
    categoriesNav: "أقسام القائمة",
    pickupFrom: "استلام من",
    deliveryFrom: "توصيل من",
    change: "تغيير",
    noPlaceTitle: "توصيل ولا استلام؟",
    noPlaceText: "اختار عشان نجهّز طلبك من أقرب فرع.",
    choose: "ابدأ الطلب",
    dishes: (n: number) => (n === 1 ? "طبق واحد" : n === 2 ? "طبقين" : `${n} أطباق`),
  },
  en: {
    eyebrow: "Indian kitchen · Cairo & Alexandria",
    title: "Menu",
    lede: "Spices toasted every morning, a charcoal tandoor, and dishes cooked slowly.",
    categoriesNav: "Menu categories",
    pickupFrom: "Pickup from",
    deliveryFrom: "Delivery from",
    change: "Change",
    noPlaceTitle: "Delivery or pickup?",
    noPlaceText: "Choose one so we can prepare your order at the nearest branch.",
    choose: "Start an order",
    dishes: (n: number) => `${n} ${n === 1 ? "dish" : "dishes"}`,
  },
} as const;

const SECTIONS = MENU_CATEGORIES.filter((category) => MENU_DISHES.some((dish) => dish.category === category.id)).map(
  (category) => ({ ...category, dishes: MENU_DISHES.filter((dish) => dish.category === category.id) }),
);

/** Fades a section's cards up one after another (WAAPI on `translate`, so hover lifts still work). */
function revealCards(grid: HTMLElement) {
  const cards = Array.from(grid.children) as HTMLElement[];
  cards.forEach((card, index) => {
    card.animate(
      [
        { opacity: 0, translate: "0 18px" },
        { opacity: 1, translate: "0 0" },
      ],
      { duration: 520, delay: Math.min(index, 8) * 55, easing: "cubic-bezier(0.22, 1, 0.36, 1)", fill: "backwards" },
    );
  });
  grid.dataset.reveal = "done";
}

type SheetState = {
  dish: MenuDish;
  initialSpice: SpiceOptionId;
  returnFocus: () => void;
};

type MenuScreenProps = {
  language: WebLanguage;
};

function PinIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d="M12 21s-6.5-5.6-6.5-11a6.5 6.5 0 0 1 13 0c0 5.4-6.5 11-6.5 11z"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
      <circle cx="12" cy="10" r="2.4" stroke="currentColor" strokeWidth="1.6" />
    </svg>
  );
}

export function MenuScreen({ language }: MenuScreenProps) {
  const router = useRouter();
  const text = copy[language];
  const [ready, setReady] = useState(false);
  const [place, setPlace] = useState<{ type: "pickup" | "delivery"; branch: string } | null>(null);
  const [categoryId, setCategoryId] = useState<MenuCategoryId>(SECTIONS[0]?.id ?? MENU_CATEGORIES[0].id);
  const [sheet, setSheet] = useState<SheetState | null>(null);
  const { askOrderType } = useCartSheet();

  // Anyone can browse the menu; the place is only asked for when they add a dish.
  // Re-read it whenever the order changes, e.g. right after the order dialog.
  useEffect(() => {
    function syncPlace() {
      const session = readOrderSession();
      if (session.branchId) {
        const branch = BRANCHES.find((item) => item.id === session.branchId);
        const type = session.orderType ?? (session.step === "delivery" ? "delivery" : "pickup");
        setPlace({ type, branch: branch ? branch.name[language] : session.branchId });
      } else {
        setPlace(null);
      }
    }
    syncPlace();
    setReady(true);
    window.addEventListener(ORDER_SESSION_UPDATED_EVENT, syncPlace);
    return () => window.removeEventListener(ORDER_SESSION_UPDATED_EVENT, syncPlace);
  }, [language]);

  // Category tiles on the home page link here as /menu?category=<id>. (Not a #hash:
  // Next's router glues a new hash onto the one it remembers, e.g. #appetizers#soup.)
  // Jump once the sections exist, then again after layout settles.
  useEffect(() => {
    if (!ready) return;
    const params = new URLSearchParams(window.location.search);
    const id = params.get("category") ?? decodeURIComponent(window.location.hash.slice(1));
    if (!id) return;
    function jump() {
      document.getElementById(id)?.scrollIntoView({ block: "start" });
    }
    jump();
    const frame = requestAnimationFrame(jump);
    const timer = setTimeout(jump, 300);
    return () => {
      cancelAnimationFrame(frame);
      clearTimeout(timer);
    };
  }, [ready]);

  const handleAdded = useCallback(() => {
    if (!readOrderSession().branchId) askOrderType();
  }, [askOrderType]);

  const quickAdd = useCallback(
    (dish: MenuDish) => {
      addOrderLine({ dishId: dish.id, unitPrice: dish.price });
      handleAdded();
    },
    [handleAdded],
  );

  const focusAfterClose = useRef<(() => void) | null>(null);
  useLayoutEffect(() => {
    if (!sheet) {
      focusAfterClose.current?.();
      focusAfterClose.current = null;
    }
  }, [sheet]);

  const closeSheet = useCallback(() => {
    focusAfterClose.current = sheet?.returnFocus ?? null;
    setSheet(null);
  }, [sheet]);

  const openSheet = useCallback((dish: MenuDish, spice: SpiceOptionId, returnFocus: () => void) => {
    setSheet({ dish, initialSpice: spice, returnFocus });
  }, []);

  // While a category click is scrolling the page, don't let the sections it passes
  // steal the highlight (it would flicker through every category on the way).
  const followScrollPausedUntil = useRef(0);

  const showCategory = useCallback((id: MenuCategoryId) => {
    setCategoryId(id);
    // Pause scroll-following until the smooth scroll lands (scrollend), or 1.2s at most.
    followScrollPausedUntil.current = performance.now() + 1200;
    window.addEventListener(
      "scrollend",
      () => {
        followScrollPausedUntil.current = 0;
      },
      { once: true },
    );
    document.querySelector(`.menu-section[data-category="${id}"]`)?.scrollIntoView({ block: "start", behavior: "smooth" });
  }, []);

  // Highlight the category for the section in view.
  useEffect(() => {
    if (!ready) return;
    const sections = Array.from(document.querySelectorAll<HTMLElement>(".menu-section"));
    const observer = new IntersectionObserver(
      (entries) => {
        if (performance.now() < followScrollPausedUntil.current) return;
        const visible = entries.filter((entry) => entry.isIntersecting);
        if (visible.length) {
          const id = visible[0].target.getAttribute("data-category") as MenuCategoryId | null;
          if (id) setCategoryId(id);
        }
      },
      { rootMargin: "-140px 0px -60% 0px" },
    );
    sections.forEach((section) => observer.observe(section));
    return () => observer.disconnect();
  }, [ready]);

  // Cards fade up in a short stagger the first time their section scrolls into view.
  useEffect(() => {
    if (!ready) return;
    const grids = Array.from(document.querySelectorAll<HTMLElement>('.menu-grid[data-reveal="pending"]'));
    if (prefersReducedMotion()) {
      grids.forEach((grid) => (grid.dataset.reveal = "done"));
      return;
    }
    const stops = grids.map((grid) => {
      const stop = inView(
        grid,
        () => {
          stop();
          revealCards(grid);
        },
        { amount: 0.08 },
      );
      return stop;
    });
    return () => stops.forEach((stop) => stop());
  }, [ready]);

  // The dark category highlight glides to the selected category (and, in the
  // phone pill row, the row scrolls to keep it in sight).
  const navRef = useRef<HTMLElement>(null);
  const highlightRef = useRef<HTMLSpanElement>(null);
  const highlightPlaced = useRef(false);

  const placeHighlight = useCallback((animated: boolean) => {
    const nav = navRef.current;
    const highlight = highlightRef.current;
    const item = nav?.querySelector<HTMLElement>(".menu-categories__item--selected");
    if (!nav || !highlight || !item) return;
    const target = { x: item.offsetLeft, y: item.offsetTop, width: item.offsetWidth, height: item.offsetHeight };
    const instant = !animated || !highlightPlaced.current || prefersReducedMotion();
    animate(highlight, target, instant ? { duration: 0 } : { type: "spring", stiffness: 260, damping: 30, mass: 0.9 });
    highlightPlaced.current = true;

    // Phone pill row scrolls sideways: bring the selected pill into view.
    // Scroll by the on-screen distance between centres, which works the same in RTL
    // (where scrollLeft counts the other way).
    if (nav.scrollWidth > nav.clientWidth + 1) {
      const itemBox = item.getBoundingClientRect();
      const navBox = nav.getBoundingClientRect();
      const delta = itemBox.left + itemBox.width / 2 - (navBox.left + navBox.width / 2);
      nav.scrollBy({ left: delta, behavior: instant ? "auto" : "smooth" });
    }
  }, []);

  // Glide whenever the selected category changes.
  useLayoutEffect(() => {
    if (ready) placeHighlight(true);
  }, [ready, categoryId, language, placeHighlight]);

  // Snap (no glide) when the bar itself changes size, e.g. sidebar ↔ pill row.
  useEffect(() => {
    const nav = navRef.current;
    if (!ready || !nav) return;
    let first = true;
    const observer = new ResizeObserver(() => {
      if (first) {
        first = false; // fires once on start; the glide above already placed it
        return;
      }
      placeHighlight(false);
    });
    observer.observe(nav);
    return () => observer.disconnect();
  }, [ready, placeHighlight]);

  function goHome() {
    const session = readOrderSession();
    writeOrderSession({
      step: "home",
      branchId: session.branchId,
      addressDraft: session.addressDraft,
      lines: session.lines,
    });
    router.push("/");
  }

  function changeLocation() {
    askOrderType();
  }

  if (!ready) {
    return null;
  }


  return (
    <div className={sheet ? "menu-page menu-page--sheet-open" : "menu-page"}>
      <div className="menu-page__inert" inert={sheet ? true : undefined}>
        {/* "Order now" only while no place is chosen; after that the cart takes over. */}
        <PlaceStepHeader language={language} onLogoClick={goHome} onOrder={place ? undefined : () => askOrderType()} />

        <section className="menu-intro">
          <div className="menu-intro__copy">
            <p className="menu-intro__eyebrow">{text.eyebrow}</p>
            <h1 className="menu-intro__title">{text.title}</h1>
            <p className="menu-intro__lede">{text.lede}</p>
          </div>

          {place ? (
            <div className="menu-place">
              <span className="menu-place__icon">
                <PinIcon />
              </span>
              <p className="menu-place__summary">
                <span className="menu-place__type">{place.type === "pickup" ? text.pickupFrom : text.deliveryFrom}</span>
                <strong className="menu-place__branch">{place.branch}</strong>
              </p>
              <button type="button" className="menu-place__change" onClick={changeLocation}>
                {text.change}
              </button>
            </div>
          ) : (
            <div className="menu-place menu-place--empty">
              <span className="menu-place__icon">
                <PinIcon />
              </span>
              <p className="menu-place__summary">
                <strong className="menu-place__branch">{text.noPlaceTitle}</strong>
                <span className="menu-place__type">{text.noPlaceText}</span>
              </p>
              <button type="button" className="pill pill--accent menu-place__start" onClick={() => askOrderType()}>
                {text.choose}
              </button>
            </div>
          )}
        </section>

        <div className="menu-layout">
          <nav ref={navRef} className="menu-categories" aria-label={text.categoriesNav}>
            <span ref={highlightRef} className="menu-categories__highlight" aria-hidden="true" />
            {SECTIONS.map((category) => {
              const label = language === "ar" ? category.labelAr : category.labelEn;
              const selected = category.id === categoryId;
              return (
                <button
                  key={category.id}
                  type="button"
                  className={selected ? "menu-categories__item menu-categories__item--selected" : "menu-categories__item"}
                  aria-current={selected ? "true" : undefined}
                  onClick={() => showCategory(category.id)}
                >
                  <span>{label}</span>
                  <span className="menu-categories__count" lang="en" dir="ltr">
                    {category.dishes.length}
                  </span>
                </button>
              );
            })}
          </nav>

          <main className="menu-page__main">
            {SECTIONS.map((category) => (
              <section
                key={category.id}
                id={category.id}
                className="menu-section"
                data-category={category.id}
                aria-labelledby={`menu-section-${category.id}`}
              >
                <header className="menu-section__head">
                  <h2 id={`menu-section-${category.id}`} className="menu-section__title">
                    {language === "ar" ? category.labelAr : category.labelEn}
                  </h2>
                  <span className="menu-section__count">{text.dishes(category.dishes.length)}</span>
                </header>
                <div className="menu-grid" data-reveal="pending">
                  {category.dishes.map((dish) => (
                    <MenuDishRow
                      key={dish.id}
                      dish={dish}
                      language={language}
                      onOpenSheet={openSheet}
                      onQuickAdd={quickAdd}
                    />
                  ))}
                </div>
              </section>
            ))}
          </main>
        </div>

        <SiteFooter language={language} />
      </div>
      {/* Keeps the sheet on screen while it springs away. */}
      <AnimatePresence>
        {sheet ? (
          <DishSheet
            key={sheet.dish.id}
            dish={sheet.dish}
            language={language}
            initialSpice={sheet.initialSpice}
            onClose={closeSheet}
            onAdded={handleAdded}
          />
        ) : null}
      </AnimatePresence>
    </div>
  );
}
