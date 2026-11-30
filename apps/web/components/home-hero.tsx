"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import Image from "next/image";

import type { WebLanguage } from "@/lib/language";

import { useCartSheet } from "./cart-sheet-provider";
import { MenuScreen, OrderPlaceBar } from "./menu-screen";
import { PlaceStepHeader } from "./place-step-header";
import { SiteFooter } from "./site-footer";

const copy = {
  ar: {
    carousel: "عروض ماهراجا",
    previous: "الشريحة السابقة",
    next: "الشريحة التالية",
    slideOf: (n: number, total: number) => `الشريحة ${n} من ${total}`,
    delivery: "توصيل",
    pickup: "استلام",
    slides: [
      { eyebrow: "مطبخ هندي · القاهرة والإسكندرية", title: "من الهند بس فاهمينك", lede: "توابل محمّصة يومياً وأطباق اتعملت على مهل." },
      { eyebrow: "من الفرن", title: "تندور على الفحم، كل يوم", lede: "دجاج تكا وخبز نان طالعين سخنين من الفحم." },
      { eyebrow: "من القدرة", title: "برياني على مهله", lede: "رز بسمتي معتّق ولحم ضاني متسبّك بالتوابل." },
    ],
  },
  en: {
    carousel: "Maharaja highlights",
    previous: "Previous slide",
    next: "Next slide",
    slideOf: (n: number, total: number) => `Slide ${n} of ${total}`,
    delivery: "Delivery",
    pickup: "Pickup",
    slides: [
      { eyebrow: "Indian kitchen · Cairo & Alexandria", title: "From India, made for you.", lede: "Spices toasted every morning and dishes cooked slowly." },
      { eyebrow: "From the tandoor", title: "Charcoal tandoor, every day.", lede: "Tikka and naan, straight off the coals." },
      { eyebrow: "From the pot", title: "Biryani, taken slowly.", lede: "Aged basmati layered with spiced lamb." },
    ],
  },
} as const;

type HomeHeroProps = {
  language: WebLanguage;
  showFork?: boolean;
  heroExiting?: boolean;
};

const heroImages = ["family-bundle", "tandoori-bundle", "biryani-bundle"] as const;

function Chevron({ direction }: { direction: "prev" | "next" }) {
  return (
    <svg className={`hero-carousel__chevron hero-carousel__chevron--${direction}`} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path d="M15 5l-7 7 7 7" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function HomeHero({
  language,
  showFork = true,
  heroExiting = false,
}: HomeHeroProps) {
  const text = copy[language];
  const slides = text.slides;
  const { askOrderType } = useCartSheet();
  const chromeRef = useRef<HTMLDivElement>(null);
  const swipeStart = useRef<{ x: number; y: number; id: number } | null>(null);
  const suppressClickUntil = useRef(0);

  // The navbar and the place bar stick together. Categories sit below that stack.
  useEffect(() => {
    const chrome = chromeRef.current;
    if (!chrome) return;
    const apply = () => {
      document.documentElement.style.setProperty("--home-chrome", `${chrome.offsetHeight}px`);
    };
    apply();
    const observer = new ResizeObserver(apply);
    observer.observe(chrome);
    return () => {
      observer.disconnect();
      document.documentElement.style.removeProperty("--home-chrome");
    };
  }, []);
  const [{ index, previous }, setSlide] = useState({ index: 0, previous: 0 });
  // The slideshow advances when the active dot's progress bar fills (a CSS animation),
  // continuously advancing to the next slide every six seconds.

  function go(next: number) {
    setSlide((current) => ({ index: (next + slides.length) % slides.length, previous: current.index }));
  }

  // Slides sit on a ring: one before the active slide, the rest after it, so the
  // last slide leads straight into the first one without rewinding.
  function offsetFrom(slide: number, active: number) {
    return ((slide - active + slides.length + 1) % slides.length) - 1;
  }

  return (
    <main className="home-screen">
      <div className={heroExiting ? "home-hero home-hero--exit" : "home-hero"}>
        <div ref={chromeRef} className="home-chrome">
          <PlaceStepHeader
            language={language}
            onLogoClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
            variant="overlay"
          />
          <OrderPlaceBar language={language} />
        </div>

        <section
          className="hero-carousel"
          style={{ marginTop: "clamp(0.5rem, 1.5vw, 1.25rem)" }}
          aria-roledescription="carousel"
          aria-label={text.carousel}
        >
          <div
            className="hero-carousel__track"
            onTouchStart={(event) => {
              suppressClickUntil.current = 0;
              const touch = event.touches[0];
              swipeStart.current = event.touches.length === 1
                ? { x: touch.clientX, y: touch.clientY, id: touch.identifier }
                : null;
            }}
            onTouchMove={(event) => {
              const start = swipeStart.current;
              const touch = event.touches[0];
              if (!start || !touch) return;
              const dx = touch.clientX - start.x;
              const dy = touch.clientY - start.y;
              // Once a vertical scroll starts, it must never become a slide change.
              if (event.touches.length !== 1 || (Math.abs(dy) > 12 && Math.abs(dy) > Math.abs(dx))) {
                swipeStart.current = null;
              }
            }}
            onTouchCancel={() => { swipeStart.current = null; }}
            onTouchEnd={(event) => {
              const start = swipeStart.current;
              swipeStart.current = null;
              if (!start) return;
              const touch = Array.from(event.changedTouches).find((item) => item.identifier === start.id);
              if (!touch) return;
              const dx = touch.clientX - start.x;
              const dy = touch.clientY - start.y;
              if (Math.abs(dx) < 45 || Math.abs(dx) < Math.abs(dy) * 1.5) return;
              suppressClickUntil.current = performance.now() + 500;
              const direction = (dx < 0 ? 1 : -1) * (language === "ar" ? -1 : 1);
              go(index + direction);
            }}
            onClickCapture={(event) => {
              if (performance.now() < suppressClickUntil.current) {
                event.preventDefault();
                event.stopPropagation();
              }
            }}
          >
            {slides.map((slide, i) => {
              const offset = offsetFrom(i, index);
              // A slide moving from one end of the ring to the other must jump, not slide across.
              const wraps = Math.abs(offset - offsetFrom(i, previous)) > 1;
              return (
                <article
                  key={slide.title}
                  className={`hero-slide hero-slide--${i + 1}${i === index ? " hero-slide--active" : ""}${wraps ? " hero-slide--wrap" : ""}`}
                  style={{ "--slide-offset": offset } as CSSProperties}
                  aria-roledescription="slide"
                  aria-label={text.slideOf(i + 1, slides.length)}
                  aria-hidden={i !== index}
                  inert={i !== index ? true : undefined}
                >
                  <Image
                    className="hero-slide__image"
                    src={`/images/hero/${heroImages[i]}.png`}
                    alt=""
                    fill
                    sizes="100vw"
                    priority={i === 0}
                  />
                  <div className="hero-slide__copy">
                    <p className="hero-slide__eyebrow">{slide.eyebrow}</p>
                    <h1 className="hero-slide__title">{slide.title}</h1>
                    <p className="hero-slide__lede">{slide.lede}</p>
                    {showFork ? (
                      <div className="hero-slide__actions">
                        <button type="button" className="pill pill--light" onClick={() => askOrderType("delivery")}>
                          {text.delivery}
                        </button>
                        <button type="button" className="pill pill--outline" onClick={() => askOrderType("pickup")}>
                          {text.pickup}
                        </button>
                      </div>
                    ) : null}
                  </div>
                </article>
              );
            })}
          </div>

          <button type="button" className="hero-carousel__arrow hero-carousel__arrow--prev" aria-label={text.previous} onClick={() => go(index - 1)}>
            <Chevron direction="prev" />
          </button>
          <button type="button" className="hero-carousel__arrow hero-carousel__arrow--next" aria-label={text.next} onClick={() => go(index + 1)}>
            <Chevron direction="next" />
          </button>

          <div className="hero-carousel__dots">
            {slides.map((slide, i) => (
              <button
                key={slide.title}
                type="button"
                className="hero-carousel__dot"
                aria-label={text.slideOf(i + 1, slides.length)}
                aria-current={i === index ? "true" : undefined}
                onClick={() => go(i)}
              >
                {i === index ? (
                  // Remounts per slide so the bar restarts; when it fills, the next slide shows.
                  <span key={index} className="hero-carousel__fill" onAnimationEnd={() => go(index + 1)} />
                ) : null}
              </button>
            ))}

          </div>
        </section>

        <MenuScreen language={language} />

        <SiteFooter language={language} onOrder={() => askOrderType()} />
      </div>
    </main>
  );
}
