"use client";

import Link from "next/link";
import { useLanguage } from "@/components/i18n/LanguageProvider";
import { LanguageSwitch } from "@/components/ui/LanguageSwitch";
import { PathMark } from "@/components/ui/PathMark";

export function SiteHeader() {
  const { t } = useLanguage();
  return (
    <header className="relative z-20 flex h-16 shrink-0 items-center justify-between gap-4 border-b border-forest/10 bg-ivory px-4 md:h-[72px] md:px-8">
      <Link href="/" className="flex items-center gap-3 rounded-lg" aria-label="পথিকা Pothika">
        <PathMark className="size-8 shrink-0" />
        <span className="flex items-baseline gap-2.5">
          <span lang="bn" className="text-[26px] font-semibold leading-none tracking-tight">
            পথিকা
          </span>
          <span lang="en" className="text-[15px] leading-none text-forest-soft">
            Pothika
          </span>
        </span>
        <span className="ml-3 hidden border-l border-moss/70 pl-4 text-sm text-forest-soft lg:inline">
          {t("brand.tagline")}
        </span>
      </Link>
      <LanguageSwitch />
    </header>
  );
}
