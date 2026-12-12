import en from "./en";
import bn from "./bn";

export type Lang = "bn" | "en";
export type MessageKey = keyof typeof en;
export type Dictionary = Record<MessageKey, string>;

export const DEFAULT_LANG: Lang = "bn";
export const dictionaries: Record<Lang, Dictionary> = { bn, en };

const BN_DIGITS = "০১২৩৪৫৬৭৮৯";

/** Writes ASCII digits as Bangla digits when the language is Bangla. */
export function localizeDigits(text: string, lang: Lang): string {
  return lang === "bn" ? text.replace(/[0-9]/g, (d) => BN_DIGITS[Number(d)]) : text;
}
