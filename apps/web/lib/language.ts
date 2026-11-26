export const LANGUAGE_COOKIE = "maharaja-web-language";

export type WebLanguage = "ar" | "en";

export function parseWebLanguage(value: string | undefined): WebLanguage {
  return value === "en" ? "en" : "ar";
}

export function languageDir(lang: WebLanguage): "rtl" | "ltr" {
  return lang === "ar" ? "rtl" : "ltr";
}