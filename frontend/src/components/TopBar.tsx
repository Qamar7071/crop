/* App shell: grouped sidebar on desktop (labels always visible), one sticky header on every screen size.
   The district and language controls live only in the header so each exists once on the page. */
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, ChevronDown, Languages, MapPin, ScanLine } from "lucide-react";
import { Link, NavLink } from "react-router";

import { useI18n } from "../i18n";
import { api } from "../lib/api";
import { DISTRICTS, useDistrict } from "../state/district";
import { Logo } from "./Logo";
import { NAV_GROUPS } from "./navItems";

/** Flat list of every page (kept for callers that want all entries). */
export const NAV_ITEMS = NAV_GROUPS.flatMap((group) => group.items);

export function DistrictSelect({ compact = false, tone = "light" }: { compact?: boolean; tone?: "light" | "dark" }) {
  const { t, district: districtName } = useI18n();
  const { district, setDistrict } = useDistrict();
  const dark = tone === "dark";
  return (
    <label className="relative flex items-center">
      <span className="sr-only">{t("district.label")}</span>
      <MapPin className={`pointer-events-none absolute start-3 h-4 w-4 ${dark ? "text-brand-300" : "text-brand-600"}`} aria-hidden="true" />
      <select
        value={district}
        onChange={(event) => setDistrict(event.target.value)}
        className={`min-h-10 appearance-none rounded-xl border py-2 ps-9 pe-8 font-semibold shadow-sm transition-colors focus:outline-none ${compact ? "text-sm" : "text-sm"} ${
          dark ? "border-white/15 bg-white/10 text-white hover:bg-white/15 [&>option]:text-gray-900" : "border-line bg-white text-gray-800 hover:border-brand-300"
        }`}
        data-testid="district-select"
      >
        <option value="">{t("district.all")}</option>
        {DISTRICTS.map((name) => (
          <option key={name} value={name}>
            {districtName(name)}
          </option>
        ))}
      </select>
      <ChevronDown className={`pointer-events-none absolute end-2.5 h-4 w-4 ${dark ? "text-white/70" : "text-gray-500"}`} aria-hidden="true" />
    </label>
  );
}

export function LanguageToggle({ compact = false }: { compact?: boolean }) {
  const { t, lang, setLang } = useI18n();
  return (
    <button
      type="button"
      onClick={() => setLang(lang === "en" ? "ur" : "en")}
      className="flex min-h-10 items-center gap-1.5 rounded-xl border border-line bg-white px-3 py-2 text-sm font-semibold text-gray-800 shadow-sm transition-colors hover:border-brand-300 hover:text-brand-800"
      aria-label={t("lang.switchLabel")}
      data-testid="lang-toggle"
    >
      <Languages className="h-4 w-4 text-brand-600" aria-hidden="true" />
      <span className={compact ? "hidden sm:inline" : ""}>{t("lang.switch")}</span>
    </button>
  );
}

/** Real model status from /api/health: shows whether scans can run right now. */
function ModelStatus() {
  const { t } = useI18n();
  const health = useQuery({ queryKey: ["health"], queryFn: api.health, staleTime: 60_000 });
  if (!health.data) return null;
  const ok = health.data.model_loaded;
  return (
    <div className="rounded-xl border border-line bg-gray-50 px-3 py-2.5" data-testid="model-status">
      <p className="flex items-center gap-2 text-xs font-semibold text-gray-800">
        <span className="relative flex h-2 w-2">
          {ok && <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-brand-500 opacity-60" />}
          <span className={`relative inline-flex h-2 w-2 rounded-full ${ok ? "bg-brand-500" : "bg-red-500"}`} />
        </span>
        {ok ? t("shell.modelReady") : t("shell.modelMissing")}
      </p>
      {ok && health.data.num_classes != null && (
        <p className="mt-0.5 ps-4 text-[11px] text-gray-500">{t("shell.modelClasses", { n: health.data.num_classes })}</p>
      )}
    </div>
  );
}

/** Desktop navigation. `hidden` keeps it mounted but out of sight (Live Scan uses the full width). */
export function Sidebar({ hidden = false }: { hidden?: boolean }) {
  const { t } = useI18n();
  return (
    <aside className={`no-print fixed inset-y-0 start-0 z-40 hidden w-[264px] flex-col border-e border-line bg-white/90 backdrop-blur ${hidden ? "" : "lg:flex"}`}>
      <div className="flex h-16 items-center px-5">
        <NavLink to="/" className="rounded-lg" aria-label={t("app.name")}>
          <Logo tagline={t("app.tagline")} />
        </NavLink>
      </div>
      <nav aria-label={t("nav.main")} className="no-scrollbar flex-1 overflow-y-auto px-3 pt-2 pb-4">
        {NAV_GROUPS.map((group) => (
          <div key={group.key} className="mb-3">
            <p className="px-3 pb-1.5 text-[11px] font-bold tracking-[0.08em] text-gray-400 uppercase">{t(group.key)}</p>
            <ul className="space-y-0.5">
              {group.items.map(({ to, key, icon: Icon, end }) => (
                <li key={to}>
                  <NavLink
                    to={to}
                    end={end}
                    className={({ isActive }) =>
                      `group relative flex min-h-9 items-center gap-3 rounded-xl px-3 py-1.5 text-[14px] font-semibold transition-colors ${
                        isActive ? "bg-brand-50 text-brand-800" : "text-gray-600 hover:bg-gray-100 hover:text-gray-900"
                      }`
                    }
                  >
                    {({ isActive }) => (
                      <>
                        {isActive && <span className="absolute inset-y-2 start-0 w-1 rounded-full bg-brand-600" aria-hidden="true" />}
                        <Icon className={`h-[18px] w-[18px] shrink-0 ${isActive ? "text-brand-600" : "text-gray-400 group-hover:text-gray-600"}`} aria-hidden="true" />
                        <span className="truncate">{t(key)}</span>
                      </>
                    )}
                  </NavLink>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </nav>
      <div className="border-t border-line p-3">
        <ModelStatus />
      </div>
    </aside>
  );
}

export function TopBar({ immersive = false }: { immersive?: boolean }) {
  const { t } = useI18n();
  return (
    <header className="no-print sticky top-0 z-30 border-b border-line bg-page/85 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-[1320px] items-center gap-3 px-4 lg:px-8">
        <NavLink to="/" className={`shrink-0 rounded-lg ${immersive ? "" : "lg:hidden"}`} aria-label={t("app.name")}>
          <Logo compact tagline={t("app.tagline")} />
        </NavLink>
        {immersive ? (
          <NavLink to="/" className="hidden items-center gap-1.5 rounded-lg px-2 py-1 text-sm font-semibold text-gray-600 hover:bg-gray-100 lg:flex">
            <ArrowLeft className="h-4 w-4 rtl:rotate-180" aria-hidden="true" />
            {t("nav.home")}
          </NavLink>
        ) : (
          <p className="hidden text-sm text-gray-500 lg:block">{t("shell.greeting")}</p>
        )}
        <div className="ms-auto flex items-center gap-2">
          <div className="hidden sm:block">
            <DistrictSelect />
          </div>
          <LanguageToggle compact />
          <Link
            to="/scanner"
            className="hidden min-h-10 items-center gap-2 rounded-xl bg-brand-700 px-4 text-sm font-semibold text-white shadow-sm transition-all hover:bg-brand-800 hover:shadow-glow active:scale-[0.98] lg:inline-flex"
            data-testid="header-scan"
          >
            <ScanLine className="h-4 w-4" aria-hidden="true" />
            {t("shell.scanCta")}
          </Link>
        </div>
      </div>
    </header>
  );
}
