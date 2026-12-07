import { Check, Globe } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { LANGS, useI18n } from "@/lib/i18n";

export default function LanguageSwitcher() {
  const { lang, setLang, t } = useI18n();
  const current = LANGS.find((l) => l.code === lang) || LANGS[0];

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          aria-label={t("header.language")}
          className="flex h-10 items-center gap-1 rounded-full px-2 text-foreground transition-colors hover:bg-secondary"
        >
          <Globe className="h-4.5 w-4.5" strokeWidth={1.6} />
          <span className="text-xs font-semibold tracking-wide">{current.short}</span>
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="min-w-[160px]">
        {LANGS.map((l) => (
          <DropdownMenuItem
            key={l.code}
            onClick={() => setLang(l.code)}
            className="flex items-center justify-between gap-3"
          >
            <span className="flex items-center gap-2.5">
              <span className="w-6 text-[11px] font-semibold text-muted-foreground">{l.short}</span>
              <span className="font-medium">{l.label}</span>
            </span>
            {lang === l.code && <Check className="h-4 w-4 text-primary" strokeWidth={2.4} />}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}