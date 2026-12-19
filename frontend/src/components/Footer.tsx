import { Mountain, ShieldCheck, Sprout } from "lucide-react";
import { Link } from "react-router";

import { useI18n } from "../i18n";
import { Logo } from "./Logo";

export function Footer() {
  const { t } = useI18n();
  const items = [
    { icon: Mountain, text: t("footer.made") },
    { icon: Sprout, text: t("footer.bridge") },
    { icon: ShieldCheck, text: t("footer.brand") },
  ];
  return (
    <footer className="no-print mt-12 border-t border-line bg-white/60 pb-28 lg:pb-0">
      <div className="mx-auto max-w-[1320px] px-4 py-8 lg:px-8">
        <div className="flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
          <Logo tagline={t("app.tagline")} />
          <ul className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:gap-6">
            {items.map(({ icon: Icon, text }) => (
              <li key={text} className="flex items-center gap-2 text-sm font-medium text-gray-600">
                <Icon className="h-4 w-4 text-brand-600" aria-hidden="true" />
                {text}
              </li>
            ))}
          </ul>
        </div>
        <div className="mt-6 flex flex-col gap-2 border-t border-line pt-5 text-xs text-gray-500 sm:flex-row sm:items-center sm:justify-between">
          <p className="max-w-2xl">{t("result.disclaimer")}</p>
          <div className="flex items-center gap-4">
            <Link to="/about" className="hover:text-gray-800">
              {t("nav.about")}
            </Link>
            <Link to="/admin" className="underline hover:text-gray-800" data-testid="staff-link">
              {t("footer.staff")}
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
