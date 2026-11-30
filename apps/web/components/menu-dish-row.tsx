"use client";

import { useEffect, useRef, useState } from "react";

import type { WebLanguage } from "@/lib/language";
import type { MenuDish, SpiceOptionId } from "@/lib/menu-data";
import { flyToCart, pop } from "@/lib/micro";

const copy = {
  ar: {
    add: (name: string) => `أضف ${name}`,
    customise: (name: string) => `اختار درجة الحرارة لـ ${name}`,
    added: "اتضاف",
    spice: "درجات حرارة",
  },
  en: {
    add: (name: string) => `Add ${name}`,
    customise: (name: string) => `Choose spice level for ${name}`,
    added: "Added",
    spice: "Spice levels",
  },
} as const;

type MenuDishRowProps = {
  dish: MenuDish;
  language: WebLanguage;
  onOpenSheet: (dish: MenuDish, spice: SpiceOptionId, returnFocus: () => void) => void;
  /** Adds one of a dish that has no options to choose. */
  onQuickAdd: (dish: MenuDish) => void;
};

function PlusIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path d="M12 5v14M5 12h14" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}

function CheckIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path d="M5 12.5l4.5 4.5L19 7.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function ChiliIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d="M14.5 6.5c2.8.3 4.5 2.4 4 5.4-.7 4.6-6.2 8.4-12.5 7.6 3.9-1.5 6-4.3 6.6-8 .3-2.2.8-4.6 1.9-5zM14.5 6.5c0-1.6.8-2.7 2.3-3"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function MenuDishRow({ dish, language, onOpenSheet, onQuickAdd }: MenuDishRowProps) {
  const text = copy[language];
  const openRef = useRef<HTMLButtonElement>(null);
  const addRef = useRef<HTMLButtonElement>(null);
  const photoRef = useRef<HTMLImageElement>(null);
  const [justAdded, setJustAdded] = useState(false);
  const needsChoice = Boolean(dish.spiceOptions);

  useEffect(() => {
    if (!justAdded) return;
    const timer = setTimeout(() => setJustAdded(false), 1400);
    return () => clearTimeout(timer);
  }, [justAdded]);

  function open() {
    onOpenSheet(dish, "regular", () => openRef.current?.focus());
  }

  function add() {
    if (needsChoice) {
      onOpenSheet(dish, "regular", () => addRef.current?.focus());
      return;
    }
    const photo = photoRef.current;
    onQuickAdd(dish);
    setJustAdded(true);
    pop(addRef.current, 1.28);
    if (photo) {
      void flyToCart(photo.currentSrc || dish.image.small, photo.getBoundingClientRect(), {
        radius: 14,
        source: photo,
      });
    }
  }

  return (
    <article className="menu-dish" data-category={dish.category}>
      {/* Blocks follow the page direction; only the English bits are isolated inline. */}
      <div className="menu-dish__copy">
        <h3 className="menu-dish__name">
          <button ref={openRef} type="button" className="menu-dish__open" onClick={open}>
            <bdi lang="en">{dish.name}</bdi>
          </button>
        </h3>
        {dish.description ? <p className="menu-dish__description">{dish.description[language]}</p> : null}
        <div className="menu-dish__meta">
          <span className="menu-dish__price" lang="en" dir="ltr">
            {dish.price} EGP
          </span>
          {needsChoice ? (
            <span className="menu-dish__tag">
              <ChiliIcon />
              {text.spice}
            </span>
          ) : null}
        </div>
      </div>

      <div className="menu-dish__media">
        {/* Remote photos from the Maharaja site; next/image would need a domain allow-list. */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          ref={photoRef}
          className="menu-dish__img"
          src={dish.image.small}
          alt=""
          width={300}
          height={300}
          loading="lazy"
          decoding="async"
        />
      </div>

      <button
        ref={addRef}
        type="button"
        className={justAdded ? "menu-dish__add menu-dish__add--done" : "menu-dish__add"}
        aria-label={needsChoice ? text.customise(dish.name) : text.add(dish.name)}
        onClick={add}
      >
        {justAdded ? <CheckIcon /> : <PlusIcon />}
      </button>
      <span className="menu-dish__status" role="status">
        {justAdded ? text.added : ""}
      </span>
    </article>
  );
}
