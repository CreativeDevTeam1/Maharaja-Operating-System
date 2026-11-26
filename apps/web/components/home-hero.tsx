"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

import type { WebLanguage } from "@/lib/language";
import { MENU_CATEGORIES, categoryPhoto } from "@/lib/menu-data";

import { useCartSheet } from "./cart-sheet-provider";
import { PlaceStepHeader } from "./place-step-header";
import { SiteFooter } from "./site-footer";

const copy = {
  ar: {
    carousel: "عروض ماهراجا",
    previous: "الشريحة السابقة",
    next: "الشريحة التالية",
    slideOf: (n: number, total: number) => `الشريحة ${n} من ${total}`,
    pause: "إيقاف العرض",
    play: "تشغيل العرض",
    delivery: "توصيل",
    pickup: "استلام",
    slides: [
      { eyebrow: "مطبخ هندي · القاهرة والإسكندرية", title: "من الهند بس فاهمينك", lede: "توابل محمّصة يومياً وأطباق اتعملت على مهل." },
      { eyebrow: "من الفرن", title: "تندور على الفحم، كل يوم", lede: "دجاج تكا وخبز نان طالعين سخنين من الفحم." },
      { eyebrow: "من القدرة", title: "برياني على مهله", lede: "رز بسمتي معتّق ولحم ضاني متسبّك بالتوابل." },
    ],
    categoriesTitle: "اختار من القائمة",
    categoriesLede: "١٢ قسم، من المقبلات للزبادي.",
    photo: "صورة",
  },
  en: {
    carousel: "Maharaja highlights",
    previous: "Previous slide",
    next: "Next slide",
    slideOf: (n: number, total: number) => `Slide ${n} of ${total}`,
    pause: "Pause slideshow",
    play: "Play slideshow",
    delivery: "Delivery",
    pickup: "Pickup",
    slides: [
      { eyebrow: "Indian kitchen · Cairo & Alexandria", title: "From India, made for you.", lede: "Spices toasted every morning and dishes cooked slowly." },
      { eyebrow: "From the tandoor", title: "Charcoal tandoor, every day.", lede: "Tikka and naan, straight off the coals." },
      { eyebrow: "From the pot", title: "Biryani, taken slowly.", lede: "Aged basmati layered with spiced lamb." },
    ],
    categoriesTitle: "Explore the menu",
    categoriesLede: "Twelve sections, from appetizers to yogurt.",
    photo: "Photo",
  },
} as const;

type HomeHeroProps = {
  language: WebLanguage;
  showFork?: boolean;
  heroExiting?: boolean;
};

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
  const router = useRouter();
  const { askOrderType } = useCartSheet();
  const [index, setIndex] = useState(0);
  // The slideshow advances when the active dot's progress bar fills (a CSS animation),
  // so pausing it is just pausing that animation: on hover, on focus, or with this button.
  const [paused, setPaused] = useState(false);

  function go(next: number) {
    setIndex((next + slides.length) % slides.length);
  }

  return (
    <main className="home-screen">
      <div className={heroExiting ? "home-hero home-hero--exit" : "home-hero"}>
        <PlaceStepHeader
          language={language}
          onLogoClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
          onOrder={() => askOrderType()}
          variant="overlay"
        />

        <section
          className="hero-carousel"
          aria-roledescription="carousel"
          aria-label={text.carousel}
          data-paused={paused ? "true" : undefined}
        >
          <div className="hero-carousel__track">
            {slides.map((slide, i) => (
              <article
                key={slide.title}
                className={`hero-slide hero-slide--${i + 1}${i === index ? " hero-slide--active" : ""}`}
                aria-roledescription="slide"
                aria-label={text.slideOf(i + 1, slides.length)}
                aria-hidden={i !== index}
                inert={i !== index ? true : undefined}
              >
                <span className="hero-slide__plate" aria-hidden="true" />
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
            ))}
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
            <button
              type="button"
              className="hero-carousel__toggle"
              aria-label={paused ? text.play : text.pause}
              aria-pressed={paused}
              onClick={() => setPaused((value) => !value)}
            >
              {paused ? (
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M8 5.5v13l10.5-6.5z" fill="currentColor" />
                </svg>
              ) : (
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M8 5h3v14H8zM13 5h3v14h-3z" fill="currentColor" />
                </svg>
              )}
            </button>
          </div>
        </section>

        <section className="home-categories" aria-labelledby="home-categories-title">
          <div className="home-categories__head">
            <h2 id="home-categories-title" className="home-categories__title">{text.categoriesTitle}</h2>
            <p className="home-categories__lede">{text.categoriesLede}</p>
          </div>
          <ul className="home-categories__grid">
            {MENU_CATEGORIES.map((category) => (
              <li key={category.id}>
                <button type="button" className="category-tile" onClick={() => router.push(`/menu?category=${category.id}`)}>
                  <span className="category-tile__photo" aria-hidden="true">
                    {categoryPhoto(category.id) ? (
                      // Remote photos from the Maharaja site; next/image would need a domain allow-list.
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        className="category-tile__img"
                        src={categoryPhoto(category.id)?.large}
                        alt=""
                        width={600}
                        height={600}
                      />
                    ) : (
                      <span>{text.photo}</span>
                    )}
                  </span>
                  <span className="category-tile__label">
                    {language === "ar" ? category.labelAr : category.labelEn}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </section>

        <SiteFooter language={language} onOrder={() => askOrderType()} />
      </div>
    </main>
  );
}
