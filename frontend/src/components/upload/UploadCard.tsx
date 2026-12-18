/* Upload Leaf Image card: drag & drop, Choose File, Camera, Analyze, crop hint, save toggle, Quick Examples. */
import { useQuery } from "@tanstack/react-query";
import { Crop, FolderOpen, Hand, ImagePlus, Leaf, RefreshCw, ScanSearch, Sun, X, ZoomIn } from "lucide-react";
import { useRef, useState, type DragEvent } from "react";

import { useI18n } from "../../i18n";
import { api } from "../../lib/api";
import { checkFile } from "../../lib/files";
import { Button, Card, CardTitle, IconBubble } from "../ui";

/** What makes a photo the scanner can read: one leaf, daylight, close, steady. */
const PHOTO_TIPS = [
  { icon: Leaf, key: "upload.tipOne" },
  { icon: Sun, key: "upload.tipLight" },
  { icon: ZoomIn, key: "upload.tipClose" },
  { icon: Hand, key: "upload.tipSteady" },
];
import { CameraButton } from "./CameraCapture";

interface Example {
  id: string;
  file: string;
  class_id: string;
  label_key: string;
}

interface Props {
  file: File | null;
  previewUrl: string | null;
  busy: boolean;
  cropHint: string;
  save: boolean;
  onFile: (file: File) => void;
  onCropHint: (crop: string) => void;
  onSave: (save: boolean) => void;
  onAnalyze: (file?: File) => void;
}

export function UploadCard({ file, previewUrl, busy, cropHint, save, onFile, onCropHint, onSave, onAnalyze }: Props) {
  const { t, crop } = useI18n();
  const input = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const model = useQuery({ queryKey: ["model"], queryFn: api.model, staleTime: Infinity });
  const examples = useQuery({
    queryKey: ["examples"],
    queryFn: async () => (await (await fetch("/examples/examples.json")).json()) as { examples: Example[] },
    staleTime: Infinity,
  });

  function accept(candidate: File | undefined, analyze = false) {
    if (!candidate) return;
    const issue = checkFile(candidate);
    if (issue) {
      setProblem(issue === "type" ? t("upload.errorType") : t("upload.errorSize"));
      return;
    }
    setProblem(null);
    onFile(candidate);
    if (analyze) onAnalyze(candidate);
  }

  async function loadExample(example: Example) {
    const blob = await (await fetch(example.file)).blob();
    accept(new File([blob], `${example.id}.jpg`, { type: "image/jpeg" }), true);
  }

  const onDrop = (event: DragEvent) => {
    event.preventDefault();
    setDragging(false);
    accept(event.dataTransfer.files?.[0]);
  };

  const preview = examples.data?.examples ?? [];
  return (
    <Card data-testid="upload-card">
      <CardTitle
        icon={
          <IconBubble>
            <ImagePlus className="h-6 w-6" />
          </IconBubble>
        }
        title={t("upload.title")}
        subtitle={t("upload.subtitle")}
      />

      <div
        onDragOver={(event) => {
          event.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={onDrop}
        className={`relative overflow-hidden rounded-2xl border-2 border-dashed text-center transition-all duration-200 ${
          dragging ? "scale-[1.01] border-brand-500 bg-brand-50" : previewUrl ? "border-transparent bg-gray-950" : "border-gray-300 bg-gray-50/70 hover:border-brand-400 hover:bg-brand-50/40"
        }`}
        data-testid="dropzone"
      >
        {previewUrl ? (
          <div className="relative">
            <img src={previewUrl} alt={t("upload.preview")} className={`mx-auto max-h-80 w-full object-contain transition-[filter] ${busy ? "brightness-90" : ""}`} />
            {busy && (
              <div className="pointer-events-none absolute inset-0" aria-hidden="true">
                <div className="absolute inset-0 bg-[linear-gradient(rgba(99,197,142,0.12)_1px,transparent_1px),linear-gradient(90deg,rgba(99,197,142,0.12)_1px,transparent_1px)] bg-[size:28px_28px]" />
                <div className="animate-beam absolute inset-x-0 h-16 -translate-y-1/2 bg-gradient-to-b from-transparent via-brand-400/45 to-transparent">
                  <div className="absolute inset-x-0 top-1/2 h-0.5 bg-brand-300 shadow-[0_0_18px_4px_rgba(99,197,142,0.8)]" />
                </div>
                {["start-3 top-3 border-s-2 border-t-2", "end-3 top-3 border-e-2 border-t-2", "start-3 bottom-3 border-s-2 border-b-2", "end-3 bottom-3 border-e-2 border-b-2"].map((pos) => (
                  <span key={pos} className={`absolute h-7 w-7 rounded-sm border-brand-300 ${pos}`} />
                ))}
              </div>
            )}
            {file && !busy && (
              <span className="absolute start-3 bottom-3 max-w-[70%] truncate rounded-lg bg-black/55 px-2.5 py-1 text-xs font-medium text-white backdrop-blur latin" dir="ltr">
                {file.name}
              </span>
            )}
          </div>
        ) : (
          <button
            type="button"
            onClick={() => input.current?.click()}
            className="group flex w-full flex-col items-center px-5 pt-8 pb-2"
            aria-label={t("upload.dropzoneLabel")}
          >
            {/* real leaf photos fanned out as the drop illustration (decorative) */}
            <span className="relative mb-5 flex h-24 w-44 items-end justify-center" aria-hidden="true">
              {preview.slice(0, 3).map((example, index) => (
                <img
                  key={example.id}
                  src={example.file}
                  alt=""
                  className={`absolute h-20 w-16 rounded-xl border-[3px] border-white object-cover shadow-card transition-transform duration-300 ${
                    ["-translate-x-12 -rotate-12 group-hover:-translate-x-14 group-hover:-rotate-[16deg]", "z-10 -translate-y-2 group-hover:-translate-y-4", "translate-x-12 rotate-12 group-hover:translate-x-14 group-hover:rotate-[16deg]"][index]
                  }`}
                />
              ))}
              <span className="absolute -bottom-2 z-20 flex h-10 w-10 items-center justify-center rounded-full bg-brand-700 text-white shadow-glow ring-4 ring-white">
                <ImagePlus className="h-5 w-5" />
              </span>
            </span>
            <span className="font-display text-lg font-bold text-gray-900 sm:text-xl">{t("upload.drop")}</span>
            <span className="mt-0.5 text-sm text-gray-500">{t("upload.or")}</span>
          </button>
        )}
        <div className={`flex flex-wrap justify-center gap-2 ${previewUrl ? "border-t border-white/10 bg-gray-900 p-3" : "px-5 pt-3"}`}>
          {previewUrl ? (
            <>
              <Button variant="secondary" onClick={() => input.current?.click()} disabled={busy}>
                <RefreshCw className="h-4 w-4" aria-hidden="true" />
                {t("upload.change")}
              </Button>
              <CameraButton onFile={(captured) => accept(captured)} />
              <Button variant="accent" onClick={() => onAnalyze()} disabled={!file || busy} className="min-w-[9rem]" data-testid="analyze-button">
                <ScanSearch className={`h-4 w-4 ${busy ? "animate-pulse" : ""}`} aria-hidden="true" />
                {busy ? t("result.analyzing") : t("upload.analyze")}
              </Button>
            </>
          ) : (
            <>
              <Button onClick={() => input.current?.click()} className="px-6 text-base" data-testid="choose-file">
                <FolderOpen className="h-5 w-5" aria-hidden="true" />
                {t("upload.choose")}
              </Button>
              <CameraButton onFile={(captured) => accept(captured)} />
            </>
          )}
        </div>
        <p className={`px-4 pt-3 pb-4 text-xs ${previewUrl ? "bg-gray-900 pt-0 text-white/60" : "text-gray-500"}`}>{t("upload.formats")}</p>
        <input
          ref={input}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          className="hidden"
          data-testid="file-input"
          onChange={(event) => {
            accept(event.target.files?.[0]);
            event.target.value = "";
          }}
        />
      </div>

      {problem && (
        <p role="alert" className="mt-3 flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-3 py-2.5 text-sm font-medium text-red-800" data-testid="upload-error">
          <X className="h-4 w-4 shrink-0" aria-hidden="true" />
          {problem}
        </p>
      )}

      <div className="mt-4 grid gap-3">
        <label className="flex flex-col gap-1.5 text-sm font-semibold text-gray-800 sm:flex-row sm:items-center sm:gap-2.5">
          <span className="flex shrink-0 items-center gap-1.5">
            <Crop className="h-4 w-4 text-brand-600" aria-hidden="true" />
            {t("upload.cropHint")}
          </span>
          <select
            value={cropHint}
            onChange={(event) => onCropHint(event.target.value)}
            className="min-h-11 w-full min-w-0 flex-1 rounded-xl border border-gray-300 bg-white px-3 py-2 font-normal shadow-sm transition-colors hover:border-brand-300 focus:border-brand-500"
            data-testid="crop-hint"
          >
            <option value="">{t("upload.cropAny")}</option>
            {(model.data?.crops ?? []).map((name) => (
              <option key={name} value={name}>
                {crop(name)}
              </option>
            ))}
          </select>
        </label>
        <label className="flex min-h-11 cursor-pointer items-center gap-2.5 rounded-xl border border-line bg-gray-50/70 px-3 text-sm font-semibold text-gray-800">
          <input
            type="checkbox"
            checked={save}
            onChange={(event) => onSave(event.target.checked)}
            className="h-5 w-5 rounded accent-brand-700"
            data-testid="save-toggle"
          />
          {t("upload.save")}
        </label>
      </div>

      <div className="mt-5 rounded-2xl border border-brand-100 bg-brand-50/60 p-4" data-testid="photo-tips">
        <p className="text-sm font-bold text-gray-900">{t("upload.tipsTitle")}</p>
        <ul className="mt-3 grid grid-cols-2 gap-x-3 gap-y-2.5">
          {PHOTO_TIPS.map(({ icon: Icon, key }) => (
            <li key={key} className="flex items-start gap-2 text-[13px] leading-snug text-gray-700">
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-white text-brand-700 shadow-sm ring-1 ring-brand-100" aria-hidden="true">
                <Icon className="h-3.5 w-3.5" />
              </span>
              <span className="pt-0.5">{t(key)}</span>
            </li>
          ))}
        </ul>
      </div>

      <div className="mt-6">
        <h3 className="mb-3 flex items-center gap-2 text-sm font-bold text-gray-900">
          <Leaf className="h-4 w-4 text-brand-600" aria-hidden="true" />
          {t("upload.quickExamples")}
        </h3>
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {(examples.data?.examples ?? []).map((example) => (
            <li key={example.id}>
              <button
                type="button"
                onClick={() => loadExample(example)}
                disabled={busy}
                className="group w-full overflow-hidden rounded-xl border border-line bg-white text-start shadow-sm transition-all hover:-translate-y-0.5 hover:border-brand-300 hover:shadow-card disabled:opacity-60"
                data-testid={`example-${example.id}`}
              >
                <span className="block overflow-hidden">
                  <img
                    src={example.file}
                    alt={t(example.label_key)}
                    className="aspect-[4/3] w-full object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                </span>
                <span className="block px-2.5 py-2 text-[13px] leading-tight font-semibold text-gray-900">{t(example.label_key)}</span>
              </button>
            </li>
          ))}
        </ul>
        <p className="mt-2 text-xs text-gray-500">{t("upload.examplesNote")}</p>
      </div>
    </Card>
  );
}
