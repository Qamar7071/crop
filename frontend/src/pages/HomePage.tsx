import { useQuery } from "@tanstack/react-query";
import {
  ArrowRight,
  BadgeCheck,
  Bot,
  Camera,
  CloudSun,
  FlaskConical,
  History,
  Languages,
  Leaf,
  Lightbulb,
  Microscope,
  ScanSearch,
  ShieldCheck,
  Sprout,
  Store,
  Tractor,
  TriangleAlert,
  Upload,
  UserCheck,
  UserRound,
  Video,
  Wheat,
} from "lucide-react";
import type { ReactNode } from "react";
import { Link } from "react-router";

import { WeatherCard } from "../components/WeatherCard";
import { TipCard } from "./TipsPage";

import { HowItWorksCard, RecentStatsCard } from "../components/InfoCards";
import { Card, CategoryBadge, ErrorBanner, Eyebrow, SectionHeader, Skeleton } from "../components/ui";
import { useI18n } from "../i18n";
import { api } from "../lib/api";
import { asNumber, formatDate, percent } from "../lib/format";
import { PHOTOS } from "../lib/photos";
import { useDistrict } from "../state/district";
import { useFarm } from "../state/farm";
import { LanguagePicker } from "../components/LanguagePicker";
import { ACTIVITY_ICONS } from "./FarmPage";

export function KeyFacts() {
  const { t } = useI18n();
  const model = useQuery({ queryKey: ["model"], queryFn: api.model, staleTime: Infinity });
  if (model.isPending) return <Skeleton className="h-28 w-full" />;
  if (model.isError) return <ErrorBanner error={model.error} onRetry={() => model.refetch()} />;
  if (!model.data.model_loaded) return <ErrorBanner error={{}} />;
  const metrics = model.data.model_card.metrics ?? {};
  const facts = [
    { label: t("home.testAccuracy"), value: percent(asNumber(metrics.test_accuracy)) },
    ...(asNumber(metrics.field_test_accuracy) !== null
      ? [{ label: t("home.fieldAccuracy"), value: percent(asNumber(metrics.field_test_accuracy)) }]
      : [{ label: t("home.macroF1"), value: asNumber(metrics.test_macro_f1)?.toFixed(3) ?? "—" }]),
    { label: t("home.classes"), value: String(model.data.classes.length) },
    { label: t("home.testImages"), value: asNumber(metrics.test_n)?.toLocaleString("en") ?? "—" },
  ];
  return (
    <div data-testid="key-facts">
      <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {facts.map((fact) => (
          <div key={fact.label} className="rounded-2xl border border-line bg-gray-50/70 p-4">
            <dt className="text-xs font-semibold text-gray-500">{fact.label}</dt>
            <dd className="mt-1.5 font-display text-2xl font-extrabold tracking-tight text-gray-900 latin sm:text-[28px]">{fact.value}</dd>
          </div>
        ))}
      </dl>
      <p className="mt-3 text-sm text-gray-600">{t("home.measuredOn")}</p>
      <p className="mt-2 flex items-start gap-2 rounded-xl bg-apricot-50 px-3 py-2 text-sm font-semibold text-apricot-700">
        <TriangleAlert className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
        {t("home.fieldWarning")}
      </p>
    </div>
  );
}

/** Shortcut card: icon, English title, Urdu title, one line of help and an arrow. */
function Tile({ to, icon, title, titleUr, body, testId, onClick }: { to?: string; icon: ReactNode; title: string; titleUr: string; body: string; testId: string; onClick?: () => void }) {
  const { lang } = useI18n();
  const content = (
    <>
      <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-700 ring-1 ring-brand-100 transition-colors group-hover:bg-brand-700 group-hover:text-white [&_svg]:h-5 [&_svg]:w-5" aria-hidden="true">
        {icon}
      </span>
      <span className="min-w-0 flex-1 text-start">
        <span className="flex flex-wrap items-baseline justify-between gap-x-2">
          <span className="font-display text-[15px] font-bold text-gray-900">{title}</span>
          {lang === "en" && <span lang="ur" dir="rtl" className="urdu text-sm font-semibold text-gray-500">{titleUr}</span>}
        </span>
        <span className="mt-0.5 block text-[13px] leading-snug text-gray-600">{body}</span>
      </span>
      <ArrowRight className="h-4 w-4 shrink-0 text-gray-300 transition-all group-hover:translate-x-0.5 group-hover:text-brand-600 rtl:rotate-180 rtl:group-hover:-translate-x-0.5" aria-hidden="true" />
    </>
  );
  const className =
    "group flex h-full min-h-[5.5rem] w-full items-center gap-3.5 rounded-2xl border border-line bg-white p-4 shadow-card transition-all duration-200 hover:-translate-y-0.5 hover:border-brand-200 hover:shadow-lift";
  return to ? (
    <Link to={to} className={className} data-testid={testId}>
      {content}
    </Link>
  ) : (
    <button type="button" onClick={onClick} className={className} data-testid={testId}>
      {content}
    </button>
  );
}

/** Large feature card with a real photograph (no data shown: only where the link goes). */
function PhotoCard({ to, image, eyebrow, title, titleUr, body, testId, icon }: { to: string; image: string; eyebrow: string; title: string; titleUr: string; body: string; testId: string; icon: ReactNode }) {
  const { lang } = useI18n();
  return (
    <Link
      to={to}
      className="group relative isolate flex min-h-[15rem] flex-col justify-end overflow-hidden rounded-3xl bg-brand-950 p-5 text-white shadow-card transition-all duration-300 hover:-translate-y-0.5 hover:shadow-lift"
      data-testid={testId}
    >
      <img src={image} alt="" loading="lazy" decoding="async" className="absolute inset-0 -z-10 h-full w-full object-cover transition-transform duration-700 group-hover:scale-105" />
      <div className="photo-fade-bottom absolute inset-0 -z-10" aria-hidden="true" />
      <span className="mb-auto inline-flex w-fit items-center gap-1.5 rounded-full bg-white/15 px-2.5 py-1 text-[11px] font-bold tracking-wide uppercase ring-1 ring-white/25 backdrop-blur-md [&_svg]:h-3.5 [&_svg]:w-3.5">
        {icon}
        {eyebrow}
      </span>
      <span className="font-display text-xl font-bold">{title}</span>
      {lang === "en" && <span lang="ur" dir="rtl" className="urdu text-base font-semibold text-white/85">{titleUr}</span>}
      <span className="mt-1 flex items-end justify-between gap-3 text-sm text-white/85">
        {body}
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white text-brand-800 transition-transform group-hover:translate-x-0.5 rtl:group-hover:-translate-x-0.5" aria-hidden="true">
          <ArrowRight className="h-4 w-4 rtl:rotate-180" />
        </span>
      </span>
    </Link>
  );
}

/** Recent activity: the latest saved scans, the latest farm records and the weather alerts. */
function RecentActivity() {
  const { t, lang } = useI18n();
  const { district } = useDistrict();
  const farm = useFarm();
  const scans = useQuery({ queryKey: ["scans", "recent"], queryFn: () => api.scans({ page: 1, page_size: 3 }) });
  const place = district || "Gilgit";
  const weather = useQuery({ queryKey: ["weather", place], queryFn: () => api.weather({ district: place }), staleTime: 15 * 60_000, retry: false });
  const alerts = (weather.data?.advisories ?? []).filter((a) => !a.en.startsWith("No rain"));
  const fieldName = (id: string) => farm.fields.find((f) => f.id === id)?.data.name ?? "";
  return (
    <section className="grid gap-4 lg:grid-cols-3" data-testid="recent-activity" aria-label={t("home.recent")}>
      <Card className="!p-5">
        <h3 className="mb-3 flex items-center gap-2.5 font-bold text-gray-900">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand-50 text-brand-700" aria-hidden="true">
            <History className="h-4 w-4" />
          </span>
          {t("home.recentScans")}
        </h3>
        {(scans.data?.items ?? []).length === 0 ? (
          <p className="rounded-xl bg-gray-50 px-3 py-4 text-sm text-gray-600">
            {t("home.noScans")}{" "}
            <Link to="/scanner" className="font-semibold text-brand-700 hover:underline">
              {t("shell.scanCta")}
            </Link>
          </p>
        ) : (
          <ul className="space-y-2">
            {scans.data?.items.map((scan) => (
              <li key={scan.id}>
                <Link to={`/history/${scan.id}`} className="flex items-center gap-3 rounded-xl p-1.5 transition-colors hover:bg-gray-50">
                  <img src={scan.thumbnail_url} alt="" className="h-12 w-12 rounded-xl object-cover ring-1 ring-line" loading="lazy" />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-semibold text-gray-900">{scan.disease}</span>
                    <span className="block text-xs text-gray-600">{scan.crop} · {formatDate(scan.created_at, lang)}</span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </Card>
      <Card className="!p-5">
        <h3 className="mb-3 flex items-center gap-2.5 font-bold text-gray-900">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand-50 text-brand-700" aria-hidden="true">
            <Tractor className="h-4 w-4" />
          </span>
          {t("home.farmUpdates")}
        </h3>
        {farm.activities.length === 0 ? (
          <p className="rounded-xl bg-gray-50 px-3 py-4 text-sm text-gray-600">
            {t("home.noFarmUpdates")}{" "}
            <Link to="/farm" className="font-semibold text-brand-800 underline">
              {t("nav.farm")}
            </Link>
          </p>
        ) : (
          <ul className="space-y-2">
            {farm.activities.slice(0, 3).map((a) => {
              const Icon = ACTIVITY_ICONS[a.data.type];
              return (
                <li key={a.id}>
                  <Link to={`/farm/fields/${a.data.fieldId}`} className="flex items-center gap-3 rounded-lg p-1 hover:bg-brand-50">
                    <span className="flex h-9 w-9 items-center justify-center rounded-full bg-brand-100 text-brand-700" aria-hidden="true">
                      <Icon className="h-4 w-4" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-semibold text-gray-900">{t(`farm.types.${a.data.type}`)} · {fieldName(a.data.fieldId)}</span>
                      <span className="block text-xs text-gray-600">{formatDate(a.data.date, lang)}</span>
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </Card>
      <Card className="!p-5" data-testid="home-alerts">
        <h3 className="mb-3 flex items-center gap-2.5 font-bold text-gray-900">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-apricot-50 text-apricot-600" aria-hidden="true">
            <TriangleAlert className="h-4 w-4" />
          </span>
          {t("home.alerts")}
        </h3>
        {alerts.length === 0 ? (
          <p className="rounded-xl bg-gray-50 px-3 py-4 text-sm text-gray-600">{weather.data?.available ? t("home.noAlerts") : t("home.alertsNeedWeather")}</p>
        ) : (
          <ul className="space-y-1.5 text-sm text-amber-950">
            {alerts.map((note) => (
              <li key={note.en} className="rounded-xl border border-apricot-100 bg-apricot-50 px-3 py-2">
                {lang === "ur" ? note.ur : note.en}
              </li>
            ))}
          </ul>
        )}
      </Card>
    </section>
  );
}

/** Greeting row: who is farming, which language, and a shortcut to the farm profile. */
function Welcome() {
  const { t } = useI18n();
  const farm = useFarm();
  const name = farm.profile?.data.farmerName;
  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-3" data-testid="home-welcome">
      <div className="min-w-0 flex-1">
        <h1 className="text-2xl font-extrabold tracking-tight text-gray-900 sm:text-[28px]">
          {name ? t("home.welcomeName", { name }) : t("home.welcome")}
        </h1>
        <p className="mt-0.5 text-sm text-gray-600">{t("home.welcomeLead")}</p>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <LanguagePicker />
        <Link
          to="/farm"
          className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-line bg-white px-4 text-sm font-semibold text-gray-800 shadow-sm transition-colors hover:border-brand-300 hover:text-brand-800"
          data-testid="welcome-profile"
        >
          <UserRound className="h-4 w-4 text-brand-600" aria-hidden="true" />
          {name ? t("home.myProfile") : t("home.setProfile")}
        </Link>
      </div>
    </div>
  );
}

/** The main call to action: a real Gilgit-Baltistan field photograph behind "scan your plant". */
function ScanHero() {
  const { t, lang } = useI18n();
  const steps = [
    { icon: Camera, text: t("how.step1") },
    { icon: ScanSearch, text: t("how.step2") },
    { icon: BadgeCheck, text: t("how.step3") },
  ];
  return (
    <section className="relative isolate overflow-hidden rounded-[28px] bg-brand-950 text-white shadow-lift" aria-labelledby="scan-hero-title">
      <img
        src={PHOTOS.terraces.src}
        alt=""
        className="absolute inset-0 -z-10 h-full w-full object-cover"
        fetchPriority="high"
        decoding="async"
      />
      <div className="photo-fade-side absolute inset-0 -z-10" aria-hidden="true" />
      <div className="grid gap-8 px-5 py-8 sm:px-10 sm:py-12 xl:grid-cols-[minmax(0,1.2fr)_minmax(0,0.8fr)] xl:items-end">
        <div className="max-w-2xl">
          <Eyebrow tone="light">
            <Sprout className="h-3.5 w-3.5" aria-hidden="true" />
            {t("home.heroEyebrow")}
          </Eyebrow>
          <h2 id="scan-hero-title" className="mt-3 text-[34px] leading-[1.08] font-extrabold tracking-tight sm:text-5xl lg:text-[56px]">
            {t("home.scanTitle")}
          </h2>
          {lang === "en" && <p lang="ur" dir="rtl" className="urdu mt-1 text-xl font-semibold text-brand-200 sm:text-2xl">اپنے پودے کو اسکین کریں</p>}
          <p className="mt-3 max-w-xl text-base text-white/85 sm:text-lg">{t("home.scanBody")}</p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link
              to="/live"
              className="inline-flex min-h-[3.25rem] items-center gap-2.5 rounded-2xl bg-apricot-500 px-6 py-3 text-base font-bold text-white shadow-[0_12px_30px_-10px_rgba(224,123,44,0.8)] transition-all hover:-translate-y-0.5 hover:bg-apricot-600 active:translate-y-0 sm:text-lg"
              data-testid="home-live-cta"
            >
              <Video className="h-5 w-5" aria-hidden="true" />
              {t("home.liveCta")}
            </Link>
            <Link
              to="/scanner"
              className="inline-flex min-h-[3.25rem] items-center gap-2.5 rounded-2xl bg-white/12 px-6 py-3 text-base font-bold text-white ring-1 ring-white/40 backdrop-blur-md transition-all hover:bg-white/20 sm:text-lg"
              data-testid="home-cta"
            >
              <Upload className="h-5 w-5" aria-hidden="true" />
              {t("home.uploadCta")}
            </Link>
          </div>
          <ul className="mt-6 flex flex-wrap gap-x-5 gap-y-2 text-sm font-medium text-white/80">
            <li className="flex items-center gap-1.5">
              <Languages className="h-4 w-4 text-brand-300" aria-hidden="true" />
              {t("home.trustLanguages")}
            </li>
            <li className="flex items-center gap-1.5">
              <ShieldCheck className="h-4 w-4 text-brand-300" aria-hidden="true" />
              {t("home.trustPrivate")}
            </li>
            <li className="flex items-center gap-1.5">
              <Leaf className="h-4 w-4 text-brand-300" aria-hidden="true" />
              {t("home.trustCrops")}
            </li>
          </ul>
        </div>
        <ol className="hidden rounded-3xl bg-white/10 p-5 ring-1 ring-white/20 backdrop-blur-xl md:block" aria-label={t("how.steps")}>
          {steps.map(({ icon: Icon, text }, index) => (
            <li key={text} className="flex items-start gap-3 py-2.5">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white text-brand-800 shadow-sm" aria-hidden="true">
                <Icon className="h-[18px] w-[18px]" />
              </span>
              <span className="pt-1 text-[15px] leading-snug">
                <span className="me-1.5 font-bold text-brand-300 latin">0{index + 1}</span>
                {text}
              </span>
            </li>
          ))}
        </ol>
      </div>
      <p className="absolute end-3 bottom-2 text-[10px] text-white/50">{PHOTOS.terraces.title}</p>
    </section>
  );
}

/** "Know the signs": real leaf photos of diseases the scanner knows, for crops grown in Gilgit-Baltistan. */
const SPOTLIGHT = ["Potato___Late_blight", "Potato___Early_blight", "Corn_(maize)___Common_rust_", "Tomato___Late_blight", "Apple___Apple_scab"];

function DiseaseSpotlight() {
  const { t, crop } = useI18n();
  const list = useQuery({ queryKey: ["diseases", "", ""], queryFn: () => api.diseases({}), staleTime: Infinity });
  const items = SPOTLIGHT.map((id) => list.data?.items.find((item) => item.id === id)).filter((item) => item !== undefined);
  if (list.isError) return null;
  return (
    <section aria-labelledby="spotlight-title" data-testid="disease-spotlight">
      <SectionHeader
        id="spotlight-title"
        title={t("home.spotlightTitle")}
        lead={t("home.spotlightLead")}
        action={
          <Link to="/library" className="inline-flex items-center gap-1 text-sm font-semibold text-brand-700 hover:text-brand-800">
            {t("nav.library")}
            <ArrowRight className="h-4 w-4 rtl:rotate-180" aria-hidden="true" />
          </Link>
        }
      />
      <ul className="no-scrollbar -mx-4 flex snap-x gap-4 overflow-x-auto px-4 pb-2 lg:mx-0 lg:grid lg:grid-cols-5 lg:overflow-visible lg:px-0">
        {list.isPending &&
          [0, 1, 2, 3, 4].map((i) => (
            <li key={i} className="w-56 shrink-0 lg:w-auto">
              <Skeleton className="aspect-[4/5] w-full rounded-2xl" />
            </li>
          ))}
        {items.map((item) => (
          <li key={item.id} className="w-56 shrink-0 snap-start lg:w-auto">
            <Link
              to={`/library/${encodeURIComponent(item.id)}`}
              className="group block h-full overflow-hidden rounded-2xl border border-line bg-white shadow-card transition-all duration-200 hover:-translate-y-0.5 hover:shadow-lift"
            >
              <div className="relative aspect-[4/3] overflow-hidden bg-gray-100">
                {item.image && (
                  <img src={item.image} alt="" loading="lazy" className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105" />
                )}
                <span className="absolute start-2 top-2">
                  <CategoryBadge category={item.category} />
                </span>
              </div>
              <div className="p-3.5">
                <p className="text-xs font-semibold text-gray-500">{crop(item.crop)}</p>
                <p className="mt-0.5 font-display font-bold text-gray-900">{item.disease}</p>
              </div>
            </Link>
          </li>
        ))}
      </ul>
      <p className="mt-2 text-xs text-gray-500">{t("home.spotlightSource")}</p>
    </section>
  );
}

export function FarmerDashboard() {
  const { t, lang, setLang } = useI18n();
  const tips = useQuery({ queryKey: ["tips"], queryFn: api.tips, staleTime: Infinity });
  return (
    <section aria-labelledby="dashboard-title" className="space-y-8" data-testid="farmer-dashboard">
      <h2 id="dashboard-title" className="sr-only">{t("home.dashboard")}</h2>
      <div className="space-y-5">
        <Welcome />
        <ScanHero />
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <PhotoCard
          to="/assistant"
          testId="tile-assistant"
          image={PHOTOS.sowing.src}
          icon={<Bot />}
          eyebrow={t("nav.assistantShort")}
          title={t("assistant.title")}
          titleUr="زرعی اے آئی اسسٹنٹ"
          body={t("home.assistantBody")}
        />
        <PhotoCard
          to="/guide"
          testId="tile-crops"
          image={PHOTOS.wheat.src}
          icon={<Wheat />}
          eyebrow={t("nav.guide")}
          title={t("guide.title")}
          titleUr="کاشتکاری کی رہنمائی"
          body={t("home.cropsBody")}
        />
        <PhotoCard
          to="/farm"
          testId="tile-farm"
          image={PHOTOS.potato.src}
          icon={<Tractor />}
          eyebrow={t("nav.farm")}
          title={t("nav.farm")}
          titleUr="میرا فارم"
          body={t("home.farmBody")}
        />
      </div>

      <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <WeatherCard />
        <div>
          <SectionHeader title={t("home.quickAccess")} />
          <div className="grid gap-3 sm:grid-cols-2">
            <Tile to="/weather" testId="tile-weather" icon={<CloudSun />} title={t("weather.pageTitle")} titleUr="موسم کی پیش گوئی" body={t("home.weatherBody")} />
            <Tile to="/history" testId="tile-history" icon={<History />} title={t("nav.history")} titleUr="میری اسکین ہسٹری" body={t("home.historyBody")} />
            <Tile to="/tips" testId="tile-tips" icon={<Lightbulb />} title={t("tips.title")} titleUr="کاشتکاری کے مشورے" body={t("home.tipsBody")} />
            <Tile to="/market" testId="tile-market" icon={<Store />} title={t("nav.market")} titleUr="منڈی کے نرخ" body={t("home.marketBody")} />
            <Tile to="/experts" testId="tile-experts" icon={<UserCheck />} title={t("nav.experts")} titleUr="ماہرین سے مدد" body={t("home.expertsBody")} />
            <Tile to="/library" testId="tile-library" icon={<Sprout />} title={t("nav.library")} titleUr="بیماریوں کی لائبریری" body={t("home.libraryBody")} />
            <div className="sm:col-span-2">
              <Tile
                testId="tile-language"
                icon={<Languages />}
                title={t("home.language")}
                titleUr="زبان کی ترتیبات"
                body={lang === "ur" ? "Switch to English" : "اردو میں تبدیل کریں"}
                onClick={() => setLang(lang === "ur" ? "en" : "ur")}
              />
            </div>
          </div>
        </div>
      </div>

      <div>
        <SectionHeader title={t("home.recent")} />
        <RecentActivity />
      </div>

      <DiseaseSpotlight />

      <div>
        <SectionHeader
          title={t("home.tipOfDay")}
          icon={<Lightbulb className="h-5 w-5 text-apricot-500" aria-hidden="true" />}
          action={
            <Link to="/tips" className="inline-flex items-center gap-1 text-sm font-semibold text-brand-700 hover:text-brand-800">
              {t("home.allTips")}
              <ArrowRight className="h-4 w-4 rtl:rotate-180" aria-hidden="true" />
            </Link>
          }
        />
        <div className="grid gap-4 md:grid-cols-2">
          {(tips.data?.items ?? []).slice(0, 2).map((tip) => (
            <TipCard key={tip.id} tip={tip} className="h-full" />
          ))}
        </div>
      </div>
    </section>
  );
}

export function HomePage() {
  const { t } = useI18n();
  return (
    <div className="animate-fade-in">
      <div className="mx-auto max-w-[1320px] space-y-8 px-4 pt-5 pb-6 lg:px-8 lg:pt-8">
        <FarmerDashboard />
        <Card className="overflow-hidden !p-0">
          <div className="grid lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]">
            <div className="relative isolate flex min-h-[16rem] flex-col justify-end overflow-hidden bg-brand-950 p-6 text-white sm:p-8">
              <img src={PHOTOS.valley.src} alt="" loading="lazy" decoding="async" className="absolute inset-0 -z-10 h-full w-full object-cover opacity-70" />
              <div className="photo-fade-bottom absolute inset-0 -z-10" aria-hidden="true" />
              <Eyebrow tone="light">
                <Microscope className="h-3.5 w-3.5" aria-hidden="true" />
                {t("home.researchEyebrow")}
              </Eyebrow>
              <h2 className="mt-2 text-2xl font-extrabold tracking-tight sm:text-3xl">{t("home.title")}</h2>
              <p className="mt-2 text-white/85">{t("home.lead")}</p>
              <Link
                to="/field-intelligence"
                className="mt-5 inline-flex w-fit items-center gap-2 rounded-xl bg-white px-4 py-2.5 text-sm font-semibold text-brand-800 transition-colors hover:bg-brand-50"
              >
                <FlaskConical className="h-4 w-4" aria-hidden="true" />
                {t("nav.field")}
              </Link>
            </div>
            <div className="p-6 sm:p-8">
              <h3 className="mb-4 flex items-center gap-2 font-bold text-gray-900">
                <Microscope className="h-5 w-5 text-brand-600" aria-hidden="true" />
                {t("home.keyFacts")}
              </h3>
              <KeyFacts />
            </div>
          </div>
        </Card>
        <div className="grid gap-5 lg:grid-cols-2">
          <HowItWorksCard />
          <RecentStatsCard />
        </div>
      </div>
    </div>
  );
}
