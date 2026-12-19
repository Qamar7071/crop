/* Small shared UI building blocks. */
import { useQuery } from "@tanstack/react-query";
import { AlertCircle, AlertTriangle, CheckCircle2, Clock, CloudOff, Inbox, Info, RotateCcw, X } from "lucide-react";
import { useEffect, useState, type ReactNode } from "react";

import { api, ApiError } from "../lib/api";
import { useI18n } from "../i18n";

export function Card({ children, className = "", ...rest }: { children: ReactNode; className?: string } & React.HTMLAttributes<HTMLElement>) {
  return (
    <section className={`rounded-2xl border border-line bg-white p-5 shadow-card sm:p-6 ${className}`} {...rest}>
      {children}
    </section>
  );
}

export function CardTitle({ icon, title, subtitle, action }: { icon?: ReactNode; title: string; subtitle?: string; action?: ReactNode }) {
  return (
    <div className="mb-5 flex items-start gap-3">
      {icon}
      <div className="min-w-0 flex-1">
        <h2 className="text-lg font-bold text-gray-900 sm:text-xl">{title}</h2>
        {subtitle && <p className="mt-0.5 text-sm text-gray-600">{subtitle}</p>}
      </div>
      {action}
    </div>
  );
}

export function IconBubble({ children, tone = "solid" }: { children: ReactNode; tone?: "solid" | "soft" }) {
  return (
    <span
      className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl [&_svg]:h-5 [&_svg]:w-5 ${tone === "solid" ? "bg-gradient-to-br from-brand-600 to-brand-800 text-white shadow-glow" : "bg-brand-100 text-brand-700 ring-1 ring-brand-200/70"}`}
      aria-hidden="true"
    >
      {children}
    </span>
  );
}

export function Skeleton({ className = "" }: { className?: string }) {
  return <div className={`animate-pulse rounded-xl bg-gradient-to-r from-gray-100 via-gray-200/70 to-gray-100 ${className}`} aria-hidden="true" />;
}

export function EmptyState({ title, body, action, icon }: { title: string; body?: string; action?: ReactNode; icon?: ReactNode }) {
  return (
    <div className="flex flex-col items-center rounded-2xl border border-dashed border-gray-300 bg-gray-50/70 px-6 py-12 text-center" data-testid="empty-state">
      <span className="mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-white text-brand-700 shadow-card ring-1 ring-line [&_svg]:h-8 [&_svg]:w-8">
        {icon ?? <Inbox className="h-8 w-8" aria-hidden="true" />}
      </span>
      <p className="font-display text-lg font-bold text-gray-900">{title}</p>
      {body && <p className="mt-1 max-w-md text-sm text-gray-600">{body}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function ErrorBanner({ error, onRetry }: { error: unknown; onRetry?: () => void }) {
  const { t } = useI18n();
  let message = t("errors.generic");
  if (error instanceof ApiError) {
    if (error.status === 0)
      message =
        error.message === "offline" ? t("live.offline") : typeof navigator !== "undefined" && !navigator.onLine ? t("errors.offline") : t("errors.network");
    else if (error.status === 503) message = `${t("errors.modelMissing")}: ${error.message}`;
    else message = error.message || message;
  }
  return (
    <div role="alert" className="flex animate-fade-in items-start gap-3 rounded-xl border border-red-200 bg-red-50/80 p-4 text-red-900">
      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-red-100 text-red-700" aria-hidden="true">
        <AlertCircle className="h-4.5 w-4.5" />
      </span>
      <p className="flex-1 self-center text-sm font-medium break-words">
        {message.split(/(https?:\/\/[^\s),]+)/g).map((part, index) =>
          /^https?:\/\//.test(part) ? (
            <a key={index} href={part} target="_blank" rel="noreferrer" className="font-semibold underline latin">
              {part}
            </a>
          ) : (
            part
          ),
        )}
      </p>
      {onRetry && (
        <button type="button" onClick={onRetry} className="flex shrink-0 items-center gap-1 self-center rounded-lg bg-white px-3 py-1.5 text-sm font-semibold text-red-800 ring-1 ring-red-200 hover:bg-red-50">
          <RotateCcw className="h-4 w-4" aria-hidden="true" />
          {t("errors.retry")}
        </button>
      )}
    </div>
  );
}

export function PendingNotice({ reason, source }: { reason?: string; source?: string }) {
  const { t } = useI18n();
  return (
    <div className="rounded-xl border border-apricot-200 bg-apricot-50 p-4 text-apricot-700" data-testid="pending">
      <p className="flex items-center gap-2 font-bold">
        <Clock className="h-4 w-4" aria-hidden="true" />
        {t("field.pending")}
      </p>
      {reason && <p className="mt-1 text-sm">{reason}</p>}
      {source && <p className="mt-1 text-xs text-amber-800 latin">{source}</p>}
    </div>
  );
}

export function Disclaimer({ text }: { text?: string }) {
  const { t } = useI18n();
  return (
    <p className="flex items-start gap-3 rounded-xl border border-apricot-200/80 bg-apricot-50 px-4 py-3 text-sm leading-relaxed text-gray-800" role="note" data-testid="disclaimer">
      <AlertTriangle className="mt-0.5 h-4.5 w-4.5 shrink-0 text-apricot-600" aria-hidden="true" />
      {text ?? t("result.disclaimer")}
    </p>
  );
}

export function Button({
  children,
  variant = "primary",
  className = "",
  ...rest
}: { children: ReactNode; variant?: "primary" | "secondary" | "ghost" | "accent" } & React.ButtonHTMLAttributes<HTMLButtonElement>) {
  const styles = {
    primary: "bg-brand-700 text-white shadow-sm hover:bg-brand-800 hover:shadow-glow disabled:bg-gray-300 disabled:text-gray-600 disabled:shadow-none",
    secondary: "border border-gray-300 bg-white text-gray-900 shadow-sm hover:border-brand-500 hover:bg-brand-50 hover:text-brand-800 disabled:opacity-50",
    ghost: "text-gray-700 hover:bg-gray-100 hover:text-gray-900 disabled:opacity-50",
    accent: "bg-apricot-500 text-white shadow-sm hover:bg-apricot-600 disabled:bg-gray-300 disabled:text-gray-600",
  }[variant];
  return (
    <button
      type="button"
      className={`inline-flex min-h-11 items-center justify-center gap-2 rounded-xl px-5 py-2.5 text-[15px] font-semibold transition-all duration-150 active:scale-[0.98] disabled:cursor-not-allowed disabled:active:scale-100 ${styles} ${className}`}
      {...rest}
    >
      {children}
    </button>
  );
}

export function CategoryBadge({ category }: { category: string }) {
  const { t } = useI18n();
  const tone: Record<string, string> = {
    healthy: "bg-brand-100 text-brand-800",
    fungal: "bg-apricot-100 text-apricot-700",
    bacterial: "bg-sky-100 text-sky-900",
    viral: "bg-purple-100 text-purple-900",
    oomycete: "bg-teal-100 text-teal-900",
    pest: "bg-rose-100 text-rose-900",
  };
  return (
    <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ring-inset ring-black/5 ${tone[category] ?? "bg-gray-100 text-gray-800"}`}>
      {t(`category.${category}`)}
    </span>
  );
}

/** Shown on online demo hosts (serverless) where saved scans are temporary and shared by all visitors. */
export function TemporaryStorageNotice() {
  const { t } = useI18n();
  const health = useQuery({ queryKey: ["health"], queryFn: api.health, staleTime: 60_000 });
  if (!health.data?.temporary_storage) return null;
  return (
    <p className="flex items-start gap-2.5 rounded-xl border border-sky-200 bg-sky-50 px-4 py-3 text-sm text-sky-950" role="note" data-testid="temporary-storage">
      <CloudOff className="mt-0.5 h-5 w-5 shrink-0 text-sky-700" aria-hidden="true" />
      {t("storage.temporary")}
    </p>
  );
}

/** Small uppercase label above a section heading ("eyebrow"). */
export function Eyebrow({ children, className = "", tone = "brand" }: { children: ReactNode; className?: string; tone?: "brand" | "light" }) {
  return (
    <p
      className={`inline-flex items-center gap-1.5 text-xs font-bold tracking-[0.08em] uppercase ${tone === "light" ? "text-brand-300" : "text-brand-600"} ${className}`}
    >
      {children}
    </p>
  );
}

/** Heading row for a block of content on a page: title, optional lead and an action on the right. */
export function SectionHeader({ title, lead, action, icon, id }: { title: string; lead?: string; action?: ReactNode; icon?: ReactNode; id?: string }) {
  return (
    <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
      <div className="min-w-0">
        <h2 id={id} className="flex items-center gap-2 text-lg font-bold text-gray-900 sm:text-xl">
          {icon}
          {title}
        </h2>
        {lead && <p className="mt-0.5 text-sm text-gray-600">{lead}</p>}
      </div>
      {action}
    </div>
  );
}

// ------------------------------------------------------------------------------------------------ toasts
type ToastTone = "success" | "info" | "error";
interface ToastItem {
  id: number;
  message: string;
  tone: ToastTone;
}
const listeners = new Set<(item: ToastItem) => void>();
let nextToast = 1;

/** Show a short confirmation at the bottom of the screen ("Saved", "Copied"). Screen readers hear it too. */
export function toast(message: string, tone: ToastTone = "success") {
  const item = { id: nextToast++, message, tone };
  listeners.forEach((listener) => listener(item));
}

export function Toaster() {
  const { t } = useI18n();
  const [items, setItems] = useState<ToastItem[]>([]);
  useEffect(() => {
    const add = (item: ToastItem) => {
      setItems((current) => [...current.slice(-2), item]);
      window.setTimeout(() => setItems((current) => current.filter((x) => x.id !== item.id)), 3800);
    };
    listeners.add(add);
    return () => {
      listeners.delete(add);
    };
  }, []);
  const icons = { success: CheckCircle2, info: Info, error: AlertCircle };
  return (
    <div className="no-print pointer-events-none fixed inset-x-0 bottom-24 z-[60] flex flex-col items-center gap-2 px-4 lg:bottom-6" role="status" aria-live="polite">
      {items.map((item) => {
        const Icon = icons[item.tone];
        return (
          <div
            key={item.id}
            className="pointer-events-auto flex max-w-md animate-fade-up items-center gap-3 rounded-2xl bg-gray-900 py-2.5 ps-3 pe-2 text-sm font-medium text-white shadow-lift"
            data-testid="toast"
          >
            <Icon className={`h-5 w-5 shrink-0 ${item.tone === "error" ? "text-red-300" : item.tone === "info" ? "text-sky-300" : "text-brand-400"}`} aria-hidden="true" />
            <span className="flex-1">{item.message}</span>
            <button
              type="button"
              onClick={() => setItems((current) => current.filter((x) => x.id !== item.id))}
              className="rounded-lg p-1 text-white/60 hover:bg-white/10 hover:text-white"
              aria-label={t("result.close")}
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
