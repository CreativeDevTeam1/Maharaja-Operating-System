import { branchesByCity } from "@/lib/branches";
import type { WebLanguage } from "@/lib/language";

const copy = {
  ar: {
    order: "اطلب",
    orderNow: "ابدأ طلبك",
    cairo: "فروع القاهرة",
    alexandria: "فروع الإسكندرية",
    contact: "تواصل معنا",
    hotline: "الخط الساخن",
    tagline: "مطبخ هندي في القاهرة والإسكندرية.",
    rights: "ماهراجا. كل الحقوق محفوظة.",
  },
  en: {
    order: "Order",
    orderNow: "Start an order",
    cairo: "Cairo branches",
    alexandria: "Alexandria branches",
    contact: "Contact",
    hotline: "Hotline",
    tagline: "An Indian kitchen in Cairo & Alexandria.",
    rights: "Maharaja. All rights reserved.",
  },
} as const;

type SiteFooterProps = {
  language: WebLanguage;
  onOrder?: () => void;
};

export function SiteFooter({ language, onOrder }: SiteFooterProps) {
  const text = copy[language];
  const cairo = branchesByCity("cairo");
  const alexandria = branchesByCity("alexandria");

  return (
    <footer className="site-footer">
      <div className="site-footer__inner">
        <div className="site-footer__lead">
          <p className="site-footer__tagline">{text.tagline}</p>
          {onOrder ? (
            <button type="button" className="pill pill--accent" onClick={onOrder}>
              {text.orderNow}
            </button>
          ) : null}
        </div>

        <div className="site-footer__columns">
          <section>
            <h2 className="site-footer__heading">{text.cairo}</h2>
            <ul className="site-footer__list site-footer__list--split">
              {cairo.map((branch) => (
                <li key={branch.id}>{branch.name[language]}</li>
              ))}
            </ul>
          </section>
          <section>
            <h2 className="site-footer__heading">{text.alexandria}</h2>
            <ul className="site-footer__list">
              {alexandria.map((branch) => (
                <li key={branch.id}>{branch.name[language]}</li>
              ))}
            </ul>
          </section>
          <section>
            <h2 className="site-footer__heading">{text.contact}</h2>
            <ul className="site-footer__list">
              <li>
                <a className="site-footer__link" href="tel:16396">
                  {text.hotline} <span lang="en" dir="ltr">16396</span>
                </a>
              </li>
            </ul>
          </section>
        </div>
      </div>

      <div className="site-footer__mark">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img className="site-footer__logo" src="/logo-light.svg" alt="Maharaja" width={500} height={250} />
      </div>

      <p className="site-footer__legal">
        <span lang="en" dir="ltr">© {new Date().getFullYear()}</span> {text.rights}
      </p>
    </footer>
  );
}
