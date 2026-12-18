/* Plant Analysis Report: the model's answer + bilingual (English/Urdu) knowledge, side by side.
   Variants: healthy, disease detected, not sure, not recognised, and "please take another photo". */
import {
  AlertOctagon,
  BookOpen,
  Bot,
  Camera,
  CheckCircle2,
  ChevronDown,
  ClipboardList,
  CloudRain,
  Download,
  FileSearch,
  Leaf,
  Lightbulb,
  PhoneCall,
  RotateCcw,
  Save,
  Share2,
  ShieldCheck,
  Stethoscope,
  Zap,
} from "lucide-react";
import { useRef, useState } from "react";
import { Link } from "react-router";

import { useI18n } from "../../i18n";
import type { PredictResponse } from "../../lib/api";
import { percent, probability } from "../../lib/format";
import { reportFileName, reportPdf, saveFile } from "../../lib/pdf";
import { useDistrict } from "../../state/district";
import { BiHeading, BiList, BiText, RetakeAdvice, ReviewNote, RiskBadge, StatusPill, viewOf } from "../report/Bilingual";
import { Button, Card, Disclaimer, ErrorBanner, Skeleton, toast } from "../ui";
import { FeedbackControl } from "./FeedbackControl";
import { GradcamViewer } from "./GradcamViewer";
import { TopPredictions } from "./TopPredictions";

interface Props {
  result: PredictResponse | null;
  previewUrl: string | null;
  loading: boolean;
  error: unknown;
  onSave?: () => void;
  saving?: boolean;
  /** "Scan another plant": clears the current photo and result. */
  onReset?: () => void;
  /** Upload progress 0-1 while the photo is being sent (null = unknown / done). */
  uploadProgress?: number | null;
}

function Row({ label, labelUr, children }: { label: string; labelUr: string; children: React.ReactNode }) {
  return (
    <div className="grid gap-1 border-b border-line py-3 last:border-0 sm:grid-cols-[9.5rem_minmax(0,1fr)] sm:gap-3">
      <dt className="text-[13px] font-semibold text-gray-500">
        <span lang="en">{label}</span> <span aria-hidden="true">/</span>{" "}
        <span lang="ur" dir="rtl" className="urdu">{labelUr}</span>
      </dt>
      <dd className="text-gray-900">{children}</dd>
    </div>
  );
}

/** Ring that fills to the model's own confidence for this photo (the real number, never rounded up). */
function ConfidenceRing({ value, tone }: { value: number; tone: "brand" | "amber" | "red" }) {
  const radius = 26;
  const circumference = 2 * Math.PI * radius;
  const color = { brand: "stroke-brand-500", amber: "stroke-amber-400", red: "stroke-apricot-500" }[tone];
  return (
    <svg viewBox="0 0 64 64" className="h-16 w-16 -rotate-90" aria-hidden="true">
      <circle cx="32" cy="32" r={radius} className="fill-none stroke-white/15" strokeWidth="6" />
      <circle
        cx="32"
        cy="32"
        r={radius}
        className={`fill-none ${color} transition-[stroke-dashoffset] duration-1000 ease-out`}
        strokeWidth="6"
        strokeLinecap="round"
        strokeDasharray={circumference}
        strokeDashoffset={circumference * (1 - Math.max(0, Math.min(1, value)))}
      />
    </svg>
  );
}

/** One titled block of the report (symptoms, causes, actions…). */
function ReportSection({ children, testId, tone = "plain" }: { children: React.ReactNode; testId?: string; tone?: "plain" | "highlight" }) {
  return (
    <section
      className={`space-y-3 rounded-2xl border p-4 sm:p-5 ${tone === "highlight" ? "border-brand-200 bg-gradient-to-br from-brand-50 to-white" : "border-line bg-white"}`}
      data-testid={testId}
    >
      {children}
    </section>
  );
}

export function ResultCard({ result, previewUrl, loading, error, onSave, saving, onReset, uploadProgress }: Props) {
  const { t, crop, lang } = useI18n();
  const { district } = useDistrict();
  const [copied, setCopied] = useState(false);
  const [pdfState, setPdfState] = useState<"idle" | "busy" | "failed">("idle");
  const reportRef = useRef<HTMLDivElement>(null);
  const report = result?.disease_info.report ?? null;
  const view = result ? viewOf(result.status, result.healthy) : null;
  const showsDisease = view === "healthy" || view === "disease" || view === "unsure";

  const scannedAt = result?.scanned_at ? new Date(result.scanned_at) : null;

  async function makePdf(): Promise<File | null> {
    if (!result || !reportRef.current) return null;
    setPdfState("busy");
    try {
      const when = scannedAt ?? new Date();
      const blob = await reportPdf(reportRef.current, `CropDoc GB: ${result.disease} (${result.crop})`);
      setPdfState("idle");
      return new File([blob], reportFileName(result.crop, result.disease, when), { type: "application/pdf" });
    } catch {
      setPdfState("failed");
      return null;
    }
  }

  async function downloadPdf() {
    const file = await makePdf();
    if (file) saveFile(file, file.name);
  }

  async function share() {
    if (!result) return;
    const name = report ? `${report.name.en} / ${report.name.ur}` : result.disease;
    const text = `CropDoc GB: ${name} (${result.crop}), ${t("result.confidence")} ${percent(result.confidence)}. ${result.disclaimer}`;
    // phones that can share files (WhatsApp, Bluetooth…) get the PDF report itself
    if (typeof navigator.canShare === "function" && navigator.share) {
      const probe = new File([""], "report.pdf", { type: "application/pdf" });
      if (navigator.canShare({ files: [probe] })) {
        const file = await makePdf();
        if (file) {
          try {
            await navigator.share({ files: [file], title: "CropDoc GB", text });
            return;
          } catch {
            /* cancelled: fall back to text */
          }
        }
      }
    }
    if (navigator.share) {
      try {
        await navigator.share({ title: "CropDoc GB", text });
        return;
      } catch {
        /* cancelled: fall back to copying */
      }
    }
    await navigator.clipboard?.writeText(text);
    setCopied(true);
    toast(t("result.copied"));
  }

  return (
    <Card className="print-card" aria-live="polite" data-testid="result-card">
      <div ref={reportRef} className="bg-white">
      <div className="print-only mb-4">
        <h1 className="text-2xl font-bold">{t("result.reportTitle")}</h1>
        <p className="text-sm">
          {t("result.reportDate")}: {new Date().toLocaleString(lang === "ur" ? "ur-PK" : "en-GB")} {district && `· ${district}`}
        </p>
      </div>
      <div className="mb-5 flex flex-wrap items-center gap-3 border-b border-line pb-4">
        <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-brand-600 to-brand-800 text-white shadow-glow" aria-hidden="true">
          <ClipboardList className="h-5 w-5" />
        </span>
        <div className="min-w-[13rem] flex-1">
          <h2 className="flex flex-wrap items-baseline gap-x-3 text-lg font-bold text-gray-900 sm:text-xl">
            <span lang="en">{t("report.title")}</span>
            <span lang="ur" dir="rtl" className="urdu text-base font-semibold text-gray-500">پودے کی تجزیاتی رپورٹ</span>
          </h2>
          {scannedAt && <p className="text-xs text-gray-500">{scannedAt.toLocaleString(lang === "ur" ? "ur-PK" : "en-GB", { dateStyle: "medium", timeStyle: "short" })}{district && ` · ${district}`}</p>}
        </div>
        {result && view !== "retake" && (
          <span
            className={`flex items-center gap-1.5 rounded-full px-3 py-1.5 text-sm font-bold ring-1 ${view === "unsure" || view === "unsupported" ? "bg-amber-50 text-amber-900 ring-amber-200" : "bg-brand-50 text-brand-800 ring-brand-200"}`}
            data-testid="confidence-badge"
          >
            <Zap className="h-4 w-4" aria-hidden="true" />
            {t("result.confidence")}: <span dir="ltr" className="latin">{probability(result.confidence)}</span>
          </span>
        )}
      </div>

      {loading && (
        <div className="space-y-4" data-testid="result-loading">
          <div className="flex items-center gap-4 rounded-2xl border border-brand-100 bg-brand-50/70 p-4">
            <span className="relative flex h-12 w-12 shrink-0 items-center justify-center" aria-hidden="true">
              <span className="animate-orbit absolute inset-0 rounded-full border-[3px] border-brand-200 border-t-brand-600" />
              <Leaf className="h-5 w-5 text-brand-700" />
            </span>
            <div className="min-w-0 flex-1">
              <p className="font-display font-bold text-gray-900">{t("result.analyzing")}</p>
              <p className="text-sm text-gray-600">{t("scanner.analysingBody")}</p>
            </div>
          </div>
          {uploadProgress != null && uploadProgress < 1 ? (
            <div data-testid="upload-progress">
              <p className="text-sm font-semibold text-brand-800">{t("upload.uploading", { n: Math.round(uploadProgress * 100) })}</p>
              <div className="mt-2 h-2 overflow-hidden rounded-full bg-gray-100" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(uploadProgress * 100)}>
                <div className="h-full rounded-full bg-gradient-to-r from-brand-500 to-brand-700 transition-all" style={{ width: `${Math.round(uploadProgress * 100)}%` }} />
              </div>
            </div>
          ) : (
            null
          )}
          <div className="grid gap-5 md:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]">
            <Skeleton className="aspect-square w-full" />
            <div className="space-y-3">
              <Skeleton className="h-28 w-full" />
              <Skeleton className="h-32 w-full" />
            </div>
          </div>
          <Skeleton className="h-24 w-full" />
        </div>
      )}

      {!loading && error != null && <ErrorBanner error={error} />}

      {!loading && error == null && !result && (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-gray-300 bg-gray-50/60 px-6 py-12 text-center text-gray-600" data-testid="result-empty">
          <span className="mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-white text-brand-600 shadow-card ring-1 ring-line" aria-hidden="true">
            <FileSearch className="h-8 w-8" />
          </span>
          <p className="max-w-sm font-medium text-gray-700">{t("result.empty")}</p>
          <ul className="mt-6 grid w-full max-w-lg gap-2 text-start sm:grid-cols-3">
            {[
              { icon: Stethoscope, key: "scanner.youGetDiagnosis" },
              { icon: Zap, key: "scanner.youGetConfidence" },
              { icon: ShieldCheck, key: "scanner.youGetCare" },
            ].map(({ icon: Icon, key }) => (
              <li key={key} className="flex items-center gap-2 rounded-xl border border-line bg-white px-3 py-2.5 text-[13px] font-semibold text-gray-700">
                <Icon className="h-4 w-4 shrink-0 text-brand-600" aria-hidden="true" />
                {t(key)}
              </li>
            ))}
          </ul>
        </div>
      )}

      {!loading && error == null && result && view && (
        <div className="space-y-5">
          {!showsDisease && <StatusPill view={view} />}

          {view === "retake" && <RetakeAdvice issues={result.quality?.issues ?? []} />}

          {(view === "unsure" || view === "unsupported") && (
            <div
              className={`flex items-start gap-3 rounded-xl border p-4 ${view === "unsupported" ? "border-red-200 bg-red-50 text-red-950" : "border-amber-300 bg-amber-50 text-amber-950"}`}
              role="alert"
              data-testid="uncertain-warning"
            >
              <AlertOctagon className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
              <div className="flex-1">
                <p className="font-bold">{view === "unsupported" ? t("result.unsupported") : t("result.lowConfidence")}</p>
                <p className="mt-1 text-sm">{view === "unsupported" ? t("result.unsupportedBody") : t("result.lowConfidenceBody")}</p>
                <p lang="ur" dir="rtl" className="urdu mt-1 text-right text-sm">
                  {view === "unsupported"
                    ? "یہ پتا اسکینر کے لیے اجنبی ہے: ہو سکتا ہے یہ ایسی فصل ہو جسے اسکینر نہیں جانتا (مثلاً خوبانی یا اخروٹ)۔ اگر یہ معاون فصلوں میں سے ہے تو فصل منتخب کر کے دوبارہ اسکین کریں، ورنہ زرعی ماہر سے مشورہ کریں۔"
                    : "ماڈل کو اس تصویر پر یقین نہیں۔ دن کی روشنی میں ایک پتے کی صاف قریبی تصویر لیں، یا پتا کسی ماہر کو دکھائیں۔"}
                </p>
              </div>
            </div>
          )}

          {showsDisease && (
            <div
              className={`relative isolate flex animate-fade-up flex-col items-start gap-4 overflow-hidden rounded-2xl p-5 text-white sm:flex-row sm:items-center sm:p-6 ${
                view === "healthy" ? "bg-gradient-to-br from-brand-600 to-brand-900" : view === "unsure" ? "bg-gradient-to-br from-gray-700 to-gray-900" : "bg-gradient-to-br from-brand-900 via-brand-950 to-gray-950"
              }`}
              data-testid="verdict"
            >
              <span className="contour absolute inset-0 -z-10 opacity-80" aria-hidden="true" />
              <div className="w-full min-w-0 flex-1">
                <StatusPill view={view} />
                <p className="mt-3 font-display text-[28px] leading-tight font-extrabold tracking-tight sm:text-[34px]" data-testid="disease-name">
                  {result.disease}
                </p>
                {report?.name.ur && (
                  <p lang="ur" dir="rtl" className="urdu text-xl font-semibold text-white/85">
                    {report.name.ur}
                  </p>
                )}
                <p className="mt-1 text-sm text-white/75">
                  {report?.crop.en || crop(result.crop)}
                  {report?.pathogen && !report.healthy && (
                    <>
                      {" · "}
                      <span className="latin italic">{report.pathogen}</span>
                    </>
                  )}
                </p>
              </div>
              <div className="flex items-center gap-3 rounded-2xl bg-white/10 py-2 ps-2 pe-4 ring-1 ring-white/15 backdrop-blur">
                <span className="relative flex items-center justify-center">
                  <ConfidenceRing value={result.confidence} tone={view === "healthy" ? "brand" : view === "unsure" ? "amber" : "red"} />
                  <span className="absolute text-[13px] font-bold latin" dir="ltr">
                    {Math.round(result.confidence * 100)}%
                  </span>
                </span>
                <span className="text-xs leading-tight text-white/75">
                  {t("result.confidence")}
                  <br />
                  <span className="text-white/55">{t("report.confidenceShort")}</span>
                </span>
              </div>
            </div>
          )}

          {showsDisease && (
            <div className="grid items-start gap-5 md:grid-cols-[12rem_minmax(0,1fr)]">
              {previewUrl && <img src={previewUrl} alt={t("upload.preview")} className="aspect-square w-full rounded-2xl object-cover shadow-card ring-1 ring-line" />}
              <dl className={`rounded-2xl border border-line bg-gray-50/60 px-4 ${previewUrl ? "" : "md:col-span-2"}`} data-testid="report-table">
                <Row label="Plant" labelUr="پودا">
                  <span className="me-3">{report?.crop.en || crop(result.crop)}</span>
                  {report?.crop.ur && <span lang="ur" dir="rtl" className="urdu inline-block text-gray-700">{report.crop.ur}</span>}
                </Row>
                <Row label={view === "unsure" ? "Possible disease" : "Disease"} labelUr={view === "unsure" ? "ممکنہ بیماری" : "بیماری"}>
                  <span className="block text-base font-bold">{result.disease}</span>
                  {report?.name.ur && <span lang="ur" dir="rtl" className="urdu block text-right text-base font-semibold text-gray-700 sm:text-left">{report.name.ur}</span>}
                </Row>
                {report?.pathogen && !report.healthy && (
                  <Row label="Cause (scientific name)" labelUr="سبب (سائنسی نام)">
                    <span className="latin italic" data-testid="pathogen">{report.pathogen}</span>
                  </Row>
                )}
                <Row label="Confidence" labelUr="تشخیص کا اعتماد">
                  <span dir="ltr" className="latin font-semibold">{probability(result.confidence)}</span>
                  <span className="ms-2 text-xs text-gray-500">{t("report.confidenceNote")}</span>
                </Row>
                {report?.risk_level && (
                  <Row label="Disease risk (general)" labelUr="بیماری کا عمومی خطرہ">
                    <RiskBadge level={report.risk_level} reason={report.risk_reason} compact />
                    <p className="mt-1 text-xs text-gray-500">{t("report.riskNote")}</p>
                  </Row>
                )}
                {scannedAt && (
                  <Row label="Scanned" labelUr="اسکین کا وقت">
                    <span data-testid="scanned-at">{scannedAt.toLocaleString(lang === "ur" ? "ur-PK" : "en-GB", { dateStyle: "medium", timeStyle: "short" })}</span>
                  </Row>
                )}
              </dl>
            </div>
          )}

          {showsDisease && report && (
            <>
              <BiText text={report.description} />
              {report.risk_level && report.risk_level !== "none" && <RiskBadge level={report.risk_level} reason={report.risk_reason} />}
              <ReportSection testId="report-actions" tone="highlight">
                <BiHeading en="Recommended actions" ur="تجویز کردہ اقدامات" icon={<Lightbulb className="h-5 w-5 text-apricot-500" aria-hidden="true" />} />
                <BiList list={report.immediate_actions} bullet="✓" />
                {!report.healthy && (
                  <div className="flex items-start gap-2.5 rounded-xl bg-white p-3 ring-1 ring-brand-100">
                    <PhoneCall className="mt-1 h-4 w-4 shrink-0 text-brand-600" aria-hidden="true" />
                    <BiText className="flex-1 text-sm font-semibold" text={report.extension_fallback} />
                  </div>
                )}
                <ReviewNote urdu={report.urdu_needs_review} />
              </ReportSection>
              <div className="grid gap-4">
                <ReportSection testId="report-symptoms">
                  <BiHeading en="Symptoms" ur="علامات" icon={<Stethoscope className="h-5 w-5 text-brand-600" aria-hidden="true" />} />
                  <BiList list={{ en: [...report.symptoms_early.en, ...report.symptoms_advanced.en], ur: [...report.symptoms_early.ur, ...report.symptoms_advanced.ur] }} />
                </ReportSection>
                {report.causes.en.length > 0 && (
                  <ReportSection testId="report-causes">
                    <BiHeading en="Possible causes" ur="بیماری کی وجوہات" icon={<FileSearch className="h-5 w-5 text-brand-600" aria-hidden="true" />} />
                    <BiList list={report.causes} />
                  </ReportSection>
                )}
                {!report.healthy && (report.spread.en || report.spread.ur) && (
                  <ReportSection testId="report-conditions">
                    <BiHeading en="Weather and conditions that favour it" ur="کن حالات میں پھیلتی ہے" icon={<CloudRain className="h-5 w-5 text-sky-600" aria-hidden="true" />} />
                    <BiText text={report.spread} />
                  </ReportSection>
                )}
              </div>
              {!report.healthy && (
                <details className="group rounded-2xl border border-line bg-white p-4 sm:p-5 open:shadow-card" data-testid="report-more">
                  <summary className="flex cursor-pointer list-none flex-wrap items-center gap-2 font-bold text-gray-900 [&::-webkit-details-marker]:hidden">
                    <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand-50 text-brand-700" aria-hidden="true">
                      <ShieldCheck className="h-4 w-4" />
                    </span>
                    <span>Prevention, safe treatment, expert help</span>
                    <span lang="ur" dir="rtl" className="urdu font-semibold text-gray-500">بچاؤ، محفوظ علاج، ماہر کی مدد</span>
                    <ChevronDown className="ms-auto h-5 w-5 text-gray-400 transition-transform group-open:rotate-180" aria-hidden="true" />
                  </summary>
                  <div className="mt-4 space-y-5">
                    {report.prevention.en.length > 0 && (
                      <section className="space-y-2" data-testid="report-prevention">
                        <BiHeading en="Prevention" ur="بچاؤ" icon={<ShieldCheck className="h-5 w-5 text-brand-700" aria-hidden="true" />} />
                        <BiList list={report.prevention} bullet="✓" />
                      </section>
                    )}
                    {report.treatment_categories.en.length > 0 && (
                      <section className="space-y-2" data-testid="report-treatment">
                        <BiHeading en="Safe treatment options" ur="محفوظ علاج کے طریقے" icon={<Stethoscope className="h-5 w-5 text-brand-700" aria-hidden="true" />} />
                        <BiList list={report.treatment_categories} />
                        <BiText
                          className="rounded-xl bg-apricot-50 p-3 text-sm text-apricot-700"
                          text={{
                            en: "If any product is used: read the label, wear gloves and a mask, keep children and animals away, and never reuse empty containers.",
                            ur: "اگر کوئی دوا استعمال ہو: لیبل پڑھیں، دستانے اور ماسک پہنیں، بچوں اور جانوروں کو دور رکھیں، اور خالی ڈبے دوبارہ استعمال نہ کریں۔",
                          }}
                        />
                      </section>
                    )}
                    {report.call_expert_when.en.length > 0 && (
                      <section className="space-y-2" data-testid="report-expert">
                        <BiHeading en="When to call an expert" ur="ماہر کو کب بلائیں" icon={<PhoneCall className="h-5 w-5 text-brand-700" aria-hidden="true" />} />
                        <BiList list={report.call_expert_when} />
                      </section>
                    )}
                  </div>
                </details>
              )}
            </>
          )}

          {showsDisease && !report && view !== "unsure" && result.disease_info.recommendations.length > 0 && (
            <div className="rounded-2xl border border-line bg-white p-4">
              {result.disease_info.description && <p className="mb-3 text-[15px] text-gray-800">{result.disease_info.description}</p>}
              <h3 className="mb-3 flex items-center gap-2 text-base font-bold text-gray-900">
                <Lightbulb className="h-5 w-5 text-amber-500" aria-hidden="true" />
                {t("result.recommendations")}
              </h3>
              <ul className="space-y-2">
                {result.disease_info.recommendations.map((tip) => (
                  <li key={tip} className="flex items-start gap-2.5 text-[15px] text-gray-800">
                    <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-brand-700" aria-hidden="true" />
                    {tip}
                  </li>
                ))}
              </ul>
            </div>
          )}

          {showsDisease && (
            <div className="grid gap-5 md:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
              <TopPredictions items={result.top3} />
              <GradcamViewer overlay={result.gradcam_png} heatmap={result.heatmap_png} modelView={result.model_view_jpeg} healthy={result.healthy} />
            </div>
          )}

          <Disclaimer />
          {result.thresholds.provisional && <p className="text-xs text-gray-500">{t("result.provisional")}</p>}
          <p className="print-only text-xs text-gray-500">
            CropDoc GB · {result.model_version} · {scannedAt ? scannedAt.toLocaleString(lang === "ur" ? "ur-PK" : "en-GB") : ""}
          </p>

          <div className="no-print space-y-4 border-t border-line pt-5">
            {showsDisease && (
              <div className="flex flex-wrap gap-2" data-testid="report-buttons">
                <Link to={`/library/${encodeURIComponent(result.class_id)}`} className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-brand-700 px-4 py-2.5 text-[15px] font-semibold text-white shadow-sm transition-all hover:bg-brand-800 hover:shadow-glow">
                  <BookOpen className="h-4 w-4" aria-hidden="true" />
                  {t("report.fullDetails")}
                </Link>
                {!result.healthy && (
                  <Link to={`/library/${encodeURIComponent(result.class_id)}#treatment`} className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-gray-300 bg-white px-4 py-2.5 text-[15px] font-semibold text-gray-900 shadow-sm transition-colors hover:border-brand-500 hover:bg-brand-50 hover:text-brand-800">
                    <Stethoscope className="h-4 w-4" aria-hidden="true" />
                    {t("report.treatment")}
                  </Link>
                )}
                <Link
                  to={`/assistant?class_id=${encodeURIComponent(result.class_id)}`}
                  className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-gray-300 bg-white px-4 py-2.5 text-[15px] font-semibold text-gray-900 shadow-sm transition-colors hover:border-brand-500 hover:bg-brand-50 hover:text-brand-800"
                  data-testid="ask-assistant"
                >
                  <Bot className="h-4 w-4" aria-hidden="true" />
                  {t("report.askAssistant")}
                </Link>
              </div>
            )}
            {showsDisease && <FeedbackControl key={result.scan_id ?? "unsaved"} scanId={result.scan_id} />}
            <div className="flex flex-wrap items-center gap-2">
              {result.saved ? (
                <span className="flex items-center gap-1.5 text-sm font-semibold text-brand-800" data-testid="saved-indicator">
                  <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                  {t("result.saved")}
                </span>
              ) : (
                onSave &&
                showsDisease && (
                  <Button variant="secondary" onClick={onSave} disabled={saving}>
                    <Save className="h-4 w-4" aria-hidden="true" />
                    {t("report.save")}
                  </Button>
                )
              )}
              {onReset && (
                <Button variant="accent" onClick={onReset} data-testid="scan-another">
                  {view === "retake" ? <Camera className="h-4 w-4" aria-hidden="true" /> : <RotateCcw className="h-4 w-4" aria-hidden="true" />}
                  {view === "retake" ? t("report.retake") : t("report.scanAnother")}
                </Button>
              )}
              {showsDisease && (
                <>
                  <Button variant="ghost" onClick={share}>
                    <Share2 className="h-4 w-4" aria-hidden="true" />
                    {t("result.share")}
                  </Button>
                  <Button variant="ghost" onClick={downloadPdf} disabled={pdfState === "busy"} data-testid="download-pdf">
                    <Download className={`h-4 w-4 ${pdfState === "busy" ? "animate-bounce" : ""}`} aria-hidden="true" />
                    {pdfState === "busy" ? t("report.preparingPdf") : t("report.downloadPdf")}
                  </Button>
                </>
              )}
              {copied && <span className="text-sm text-gray-600" role="status">{t("result.copied")}</span>}
              {pdfState === "failed" && (
                <span className="text-sm text-red-700" role="alert">
                  {t("report.pdfFailed")}
                </span>
              )}
            </div>
          </div>
        </div>
      )}
      </div>
    </Card>
  );
}
