import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useEffect, useMemo, useRef, useState } from "react";

import { Check, ScanLine } from "lucide-react";

import { HowItWorksCard, RecentStatsCard } from "../components/InfoCards";
import { ResultCard } from "../components/result/ResultCard";
import { UploadCard } from "../components/upload/UploadCard";
import { useI18n } from "../i18n";
import { api, type PredictResponse } from "../lib/api";
import { prepareUpload } from "../lib/files";
import { useDistrict } from "../state/district";
import { lastScan } from "../state/lastScan";

export function ScannerPage() {
  const { t } = useI18n();
  const { district } = useDistrict();
  const queryClient = useQueryClient();
  // start from the last scan of this visit (e.g. coming back from the treatment guide)
  const [file, setFile] = useState<File | null>(() => lastScan.file);
  const [cropHint, setCropHint] = useState(() => lastScan.cropHint);
  const [save, setSave] = useState(true);
  const [result, setResult] = useState<PredictResponse | null>(() => lastScan.result);
  const restored = useRef(lastScan.result !== null);
  const [progress, setProgress] = useState<number | null>(null); // upload progress 0-1 (slow mobile data)

  useEffect(() => {
    lastScan.file = file;
    lastScan.result = result;
    lastScan.cropHint = cropHint;
  }, [file, result, cropHint]);

  useEffect(() => {
    // on phones the report sits below the photo: show it again straight away when coming back
    if (restored.current && window.matchMedia("(max-width: 1279px)").matches) {
      document.querySelector('[data-testid="result-card"]')?.scrollIntoView({ block: "start" });
    }
  }, []);

  // preview URL derived from the file; released when the file changes or the page unmounts
  const previewUrl = useMemo(() => (file ? URL.createObjectURL(file) : null), [file]);
  useEffect(() => () => {
    if (previewUrl) URL.revokeObjectURL(previewUrl);
  }, [previewUrl]);

  const mutation = useMutation({
    mutationFn: async (vars: { file: File; save: boolean }) => {
      setProgress(0);
      const prepared = await prepareUpload(vars.file);
      return api.predict(prepared, {
        cropHint: cropHint || undefined,
        district: district || undefined,
        save: vars.save,
        onProgress: setProgress,
      });
    },
    onSettled: () => setProgress(null),
    onSuccess: (data) => {
      setResult(data);
      if (data.saved) {
        queryClient.invalidateQueries({ queryKey: ["scans"] });
        queryClient.invalidateQueries({ queryKey: ["stats"] });
      }
    },
  });

  const analyze = (candidate?: File) => {
    const target = candidate ?? file;
    if (!target) return;
    setResult(null);
    mutation.mutate({ file: target, save });
  };

  // where the farmer is in the flow, from real state only: photo chosen → analysing → report ready
  const stage = result ? 3 : mutation.isPending ? 2 : file ? 1 : 0;
  const steps = [t("scanner.stepPhoto"), t("scanner.stepAnalyse"), t("scanner.stepReport")];

  return (
    <div className="animate-fade-in">
      <div className="mx-auto max-w-[1320px] px-4 pt-5 pb-5 lg:px-8 lg:pt-8">
        <div className="flex flex-wrap items-end justify-between gap-4 border-b border-line pb-5">
          <div className="max-w-2xl">
            <p className="mb-1.5 flex items-center gap-1.5 text-xs font-bold tracking-[0.1em] text-brand-600 uppercase">
              <ScanLine className="h-3.5 w-3.5" aria-hidden="true" />
              {t("hero.tagline1")} {t("hero.tagline2")}
            </p>
            <h1 className="text-[28px] leading-tight font-extrabold tracking-tight text-gray-900 sm:text-4xl">
              {t("hero.title1")} <span className="text-brand-600">{t("hero.title2")}</span>
            </h1>
            <p className="mt-2 text-base text-gray-600 sm:text-lg">{t("hero.subtitle")}</p>
          </div>
          <ol className="no-print flex items-center gap-2 text-sm font-semibold" aria-label={t("how.steps")} data-testid="scan-steps">
            {steps.map((label, index) => {
              const done = stage >= [1, 3, 3][index];
              const current = !done && (index === 0 ? stage === 0 : index === 1 && stage >= 1);
              const active = done || current;
              return (
                <li key={label} className="flex items-center gap-2">
                  {index > 0 && <span className={`h-px w-5 sm:w-8 ${active ? "bg-brand-500" : "bg-gray-300"}`} aria-hidden="true" />}
                  <span
                    className={`flex items-center gap-2 rounded-full py-1 ps-1 pe-3 transition-colors ${active ? "bg-brand-50 text-brand-800 ring-1 ring-brand-200" : "text-gray-500"}`}
                    aria-current={current ? "step" : undefined}
                  >
                    <span
                      className={`flex h-6 w-6 items-center justify-center rounded-full text-xs latin ${done ? "bg-brand-600 text-white" : active ? "bg-white text-brand-700 ring-1 ring-brand-300" : "bg-gray-200 text-gray-600"}`}
                    >
                      {done ? <Check className="h-3.5 w-3.5" aria-hidden="true" /> : index + 1}
                    </span>
                    <span className="hidden sm:inline">{label}</span>
                  </span>
                </li>
              );
            })}
          </ol>
        </div>
      </div>
      <div className="mx-auto max-w-[1320px] px-4 pb-6 lg:px-8">
        <h2 className="sr-only">{t("nav.scanner")}</h2>
        {/* phone/tablet order: upload, result, info. Desktop: upload + info on the left, result on the right */}
        <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)]">
          <div className="xl:col-start-1 xl:row-start-1">
            <UploadCard
              file={file}
              previewUrl={previewUrl}
              busy={mutation.isPending}
              cropHint={cropHint}
              save={save}
              onFile={(next) => {
                setFile(next);
                setResult(null);
                mutation.reset();
              }}
              onCropHint={setCropHint}
              onSave={setSave}
              onAnalyze={analyze}
            />
          </div>
          <div className="xl:col-start-2 xl:row-start-1">
            <ResultCard
              result={result}
              previewUrl={previewUrl}
              loading={mutation.isPending}
              uploadProgress={progress}
              error={mutation.error}
              saving={mutation.isPending}
              onSave={file ? () => mutation.mutate({ file, save: true }) : undefined}
              onReset={() => {
                setFile(null);
                setResult(null);
                mutation.reset();
                window.scrollTo({ top: 0, behavior: "smooth" });
              }}
            />
          </div>
        </div>
        <div className="no-print mt-5 grid gap-5 lg:grid-cols-2">
          <HowItWorksCard />
          <RecentStatsCard />
        </div>
      </div>
    </div>
  );
}
