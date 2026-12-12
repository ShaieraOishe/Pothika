"use client";

import { useLanguage } from "@/components/i18n/LanguageProvider";
import type { Lang } from "@/lib/i18n";

const OPTIONS: { lang: Lang; label: string }[] = [
  { lang: "bn", label: "বাংলা" },
  { lang: "en", label: "English" },
];

export function LanguageSwitch() {
  const { lang, setLang, t } = useLanguage();
  return (
    <div role="group" aria-label={t("lang.label")} className="flex rounded-full bg-sage p-1">
      {OPTIONS.map((o) => {
        const active = o.lang === lang;
        return (
          <button
            key={o.lang}
            type="button"
            lang={o.lang}
            aria-pressed={active}
            onClick={() => setLang(o.lang)}
            className={`min-h-9 rounded-full px-3.5 text-sm transition-colors ${
              active ? "bg-white text-forest shadow-[0_1px_3px_rgb(52_75_69/0.15)]" : "text-forest-soft hover:text-forest"
            }`}
          >
            {o.label}
          </button>
        );
      })}
    </div>
  );
}
