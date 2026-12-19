import { useQuery } from "@tanstack/react-query";
import { BookOpen, Cpu, ShieldCheck, Scale, Sprout } from "lucide-react";
import { Link } from "react-router";

import { PageShell } from "../components/PageShell";
import { PHOTOS } from "../lib/photos";
import { Card, CardTitle, Disclaimer, EmptyState, IconBubble } from "../components/ui";
import { useI18n } from "../i18n";
import { api } from "../lib/api";
import { KeyFacts } from "./HomePage";

export function AboutPage() {
  const { t } = useI18n();
  const model = useQuery({ queryKey: ["model"], queryFn: api.model, staleTime: Infinity });
  const card = model.data?.model_card;
  return (
    <PageShell image={PHOTOS.terraces.src} eyebrow={t("app.name")} title={t("about.title")} lead={t("about.what")}>
      <Card>
        <CardTitle icon={<IconBubble tone="soft"><Cpu className="h-6 w-6" /></IconBubble>} title={t("about.model")} />
        {model.data?.model_loaded ? (
          <>
            <p className="mb-3 text-gray-800">
              {String(card?.architecture ?? "")} · {t("about.version")}: <span className="latin font-semibold">{model.data.model_version}</span>
            </p>
            <KeyFacts />
            {Array.isArray(card?.limitations) && (
              <ul className="mt-4 list-disc space-y-1 ps-5 text-sm text-gray-700">
                {card.limitations.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            )}
          </>
        ) : (
          <p className="text-gray-700">{t("about.notLoaded")}</p>
        )}
      </Card>
      <div className="grid gap-5 lg:grid-cols-2">
        <Card>
          <CardTitle icon={<IconBubble tone="soft"><BookOpen className="h-6 w-6" /></IconBubble>} title={t("about.data")} />
          <p className="text-gray-800">{t("about.dataBody")}</p>
          <p className="mt-3 text-sm text-gray-700">{t("result.coverage")}</p>
        </Card>
        <Card>
          <CardTitle icon={<IconBubble tone="soft"><ShieldCheck className="h-6 w-6" /></IconBubble>} title={t("result.disclaimer").split(".")[0]} />
          <p className="font-semibold text-gray-900">{t("about.notReplacement")}</p>
          <p className="mt-3 text-gray-800">{t("about.privacy")}</p>
        </Card>
      </div>
      <Card>
        <CardTitle icon={<IconBubble tone="soft"><Scale className="h-6 w-6" /></IconBubble>} title={t("about.licenses")} />
        <p className="text-gray-800">{t("about.licensesBody")}</p>
        <h3 className="mt-5 mb-2 text-sm font-bold text-gray-900">{t("about.photoCredits")}</h3>
        <ul className="grid gap-2 sm:grid-cols-2" data-testid="photo-credits">
          {Object.values(PHOTOS).map((photo) => (
            <li key={photo.src} className="flex items-center gap-3 rounded-xl border border-line p-2">
              <img src={photo.src} alt="" loading="lazy" className="h-12 w-16 shrink-0 rounded-lg object-cover" />
              <p className="min-w-0 text-xs text-gray-600 latin">
                <a href={photo.source} target="_blank" rel="noreferrer" className="font-semibold text-gray-900 hover:underline">
                  {photo.title}
                </a>
                <br />
                {photo.author} · {photo.license}
              </p>
            </li>
          ))}
        </ul>
      </Card>
      <Disclaimer />
    </PageShell>
  );
}

export function NotFoundPage() {
  const { t } = useI18n();
  return (
    <PageShell title={t("notFound.title")}>
      <EmptyState
        icon={<Sprout />}
        title={t("notFound.title")}
        action={
          <Link to="/" className="inline-flex min-h-11 items-center rounded-xl bg-brand-700 px-5 font-semibold text-white hover:bg-brand-800">
            {t("notFound.back")}
          </Link>
        }
      />
    </PageShell>
  );
}
