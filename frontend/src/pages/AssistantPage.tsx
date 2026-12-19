/* AI Agriculture Assistant: farmers ask in Urdu, Roman Urdu or English, by typing, by voice or with a photo.
   Answers are grounded in the CropDoc knowledge base (verified passages are shown directly when the AI
   service is not configured). Chats are kept only on this phone. */
import { useMutation, useQuery } from "@tanstack/react-query";
import {
  BadgeCheck,
  BookOpen,
  Camera,
  CheckCircle2,
  Database,
  ExternalLink,
  FlaskConical,
  History,
  Info,
  Leaf,
  Lightbulb,
  Mic,
  MicOff,
  PhoneCall,
  Plus,
  Send,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Sprout,
  Stethoscope,
  Trash2,
  TrendingUp,
  User,
  Volume2,
  Wheat,
  X,
  type LucideIcon,
} from "lucide-react";
import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import { Link, useSearchParams } from "react-router";

import { LeafMark } from "../components/Logo";
import { Card, Disclaimer, ErrorBanner, toast } from "../components/ui";
import { useI18n } from "../i18n";
import { api, type AssistantReply, type ChatTurn, type PredictResponse } from "../lib/api";
import { checkFile, prepareUpload } from "../lib/files";
import { percent } from "../lib/format";
import { PHOTOS } from "../lib/photos";

const URDU = /[؀-ۿ]/;
const SUGGESTIONS = [
  "میری فصل کے پتے پیلے کیوں ہو رہے ہیں؟",
  "گندم کی فصل کو بیماری سے کیسے بچاؤں؟",
  "What is the best way to protect tomato plants?",
  "How can I improve my crop yield?",
  "Which fertilizer is suitable for my crop?",
];
/** One icon per suggested question, in the same order as SUGGESTIONS. */
const SUGGESTION_ICONS: LucideIcon[] = [Leaf, Wheat, ShieldCheck, TrendingUp, FlaskConical];
const STORE_KEY = "cropdoc.chats";
const MAX_CHATS = 20;

interface Turn extends ChatTurn {
  reply?: AssistantReply;
  scan?: { disease: string; crop: string; confidence: number; status: string };
}

interface Chat {
  id: string;
  title: string;
  updatedAt: string;
  turns: Turn[];
}

function loadChats(): Chat[] {
  try {
    const chats = JSON.parse(localStorage.getItem(STORE_KEY) ?? "[]") as Chat[];
    return Array.isArray(chats) ? chats : [];
  } catch {
    return [];
  }
}

function saveChats(chats: Chat[]): void {
  try {
    localStorage.setItem(STORE_KEY, JSON.stringify(chats.slice(0, MAX_CHATS)));
  } catch {
    /* storage full or blocked: the chat still works, it is just not kept */
  }
}

function relatedLink(item: AssistantReply["related"][number]): string {
  if (item.kind === "disease") return `/library/${encodeURIComponent(item.id)}`;
  if (item.kind === "crop") return `/crops/${encodeURIComponent(item.id)}`;
  return "/tips";
}

// ------------------------------------------------------------------------------------------------ speech
type Recognition = {
  lang: string;
  interimResults: boolean;
  onresult: ((event: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onend: (() => void) | null;
  onerror: (() => void) | null;
  start: () => void;
  stop: () => void;
};

function recognitionClass(): (new () => Recognition) | null {
  const w = window as unknown as { SpeechRecognition?: new () => Recognition; webkitSpeechRecognition?: new () => Recognition };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

function voiceFor(lang: "ur" | "en"): SpeechSynthesisVoice | null | undefined {
  if (typeof speechSynthesis === "undefined") return undefined; // no read-aloud in this browser
  return speechSynthesis.getVoices().find((v) => v.lang.toLowerCase().startsWith(lang)) ?? null;
}

function ReadAloud({ text }: { text: string }) {
  const { t } = useI18n();
  const lang = URDU.test(text) ? "ur" : "en";
  const [voice, setVoice] = useState(() => voiceFor(lang));
  useEffect(() => {
    if (typeof speechSynthesis === "undefined") return;
    const update = () => setVoice(voiceFor(lang));
    speechSynthesis.addEventListener("voiceschanged", update);
    return () => speechSynthesis.removeEventListener("voiceschanged", update);
  }, [lang]);
  if (voice === undefined) return null;
  const missing = voice === null;
  return (
    <button
      type="button"
      disabled={missing}
      onClick={() => {
        speechSynthesis.cancel();
        const utterance = new SpeechSynthesisUtterance(text);
        utterance.lang = lang === "ur" ? "ur-PK" : "en-US";
        if (voice) utterance.voice = voice;
        speechSynthesis.speak(utterance);
      }}
      title={missing ? t(lang === "ur" ? "assistant.noUrduVoice" : "assistant.noVoice") : t("assistant.readAloud")}
      aria-label={t("assistant.readAloud")}
      className="inline-flex items-center gap-1 rounded-full bg-white px-2.5 py-1 font-semibold text-gray-700 ring-1 ring-line transition-colors hover:text-brand-800 hover:ring-brand-200 disabled:opacity-50"
      data-testid="read-aloud"
    >
      <Volume2 className="h-3.5 w-3.5" aria-hidden="true" />
      {t("assistant.readAloud")}
    </button>
  );
}

// ------------------------------------------------------------------------------------------------ formatting
/* Replies come as short lines and "• Label: text" bullets (knowledge base) or light markdown (AI). They are shown
   as paragraphs, lists and labelled callouts so treatment steps and warnings stand out. Nothing is added to
   or removed from the text itself. */
type Block = { kind: "p"; text: string } | { kind: "h"; text: string } | { kind: "list"; items: string[] };

const BULLET = /^\s*(?:[•*\-–]|\d+[.)])\s+/;

function toBlocks(content: string): Block[] {
  const blocks: Block[] = [];
  for (const raw of content.split("\n")) {
    const line = raw.trim();
    if (!line) continue;
    if (BULLET.test(line)) {
      const item = line.replace(BULLET, "");
      const last = blocks[blocks.length - 1];
      if (last?.kind === "list") last.items.push(item);
      else blocks.push({ kind: "list", items: [item] });
    } else if (/^#{1,4}\s+/.test(line)) blocks.push({ kind: "h", text: line.replace(/^#{1,4}\s+/, "") });
    else blocks.push({ kind: "p", text: line });
  }
  return blocks;
}

/** **bold** → <strong>; everything else stays plain text. */
function inline(text: string): ReactNode {
  return text.split(/(\*\*[^*]+\*\*)/g).map((part, index) =>
    /^\*\*[^*]+\*\*$/.test(part) ? <strong key={index} className="font-semibold text-gray-900">{part.slice(2, -2)}</strong> : part,
  );
}

/** Icons and colours for the labels the knowledge base uses ("Signs:", "Do now:", "Risk:"…), English and Urdu. */
function labelStyle(label: string): { icon: LucideIcon; tone: string } | null {
  const l = label.toLowerCase();
  if (/risk|خطرہ/.test(l)) return { icon: ShieldAlert, tone: "border-apricot-200 bg-apricot-50 text-apricot-700" };
  if (/expert|ماہر/.test(l)) return { icon: PhoneCall, tone: "border-sky-200 bg-sky-50 text-sky-900" };
  if (/do now|act|what to do|ابھی|اقدام|کیا کریں/.test(l)) return { icon: CheckCircle2, tone: "border-brand-200 bg-brand-50 text-brand-900" };
  if (/sign|symptom|علامات|نشانیاں/.test(l)) return { icon: Stethoscope, tone: "border-line bg-gray-50 text-gray-900" };
  if (/prevent|بچاؤ/.test(l)) return { icon: ShieldCheck, tone: "border-brand-200 bg-brand-50 text-brand-900" };
  return null;
}

function ListItem({ item }: { item: string }) {
  const urdu = URDU.test(item);
  const match = item.match(/^([^:：]{2,32})[:：]\s*(.+)$/);
  const style = match ? labelStyle(match[1]) : null;
  if (match && style) {
    const Icon = style.icon;
    const parts = match[2].split(/;\s+|؛\s*/).filter(Boolean);
    return (
      <li className={`rounded-xl border px-3 py-2.5 ${style.tone}`} lang={urdu ? "ur" : "en"} dir={urdu ? "rtl" : "ltr"}>
        <p className={`flex items-center gap-1.5 text-[13px] font-bold ${urdu ? "urdu" : ""}`}>
          <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
          {match[1]}
        </p>
        {parts.length > 1 ? (
          <ul className={`mt-1 space-y-1 text-[15px] text-gray-800 ${urdu ? "urdu" : ""}`}>
            {parts.map((part) => (
              <li key={part} className="flex gap-2">
                <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-current opacity-50" aria-hidden="true" />
                <span>{inline(part)}</span>
              </li>
            ))}
          </ul>
        ) : (
          <p className={`mt-0.5 text-[15px] text-gray-800 ${urdu ? "urdu" : ""}`}>{inline(match[2])}</p>
        )}
      </li>
    );
  }
  return (
    <li className={`flex gap-2.5 text-[15px] text-gray-800 ${urdu ? "urdu" : ""}`} lang={urdu ? "ur" : "en"} dir={urdu ? "rtl" : "ltr"}>
      <span className="mt-2.5 h-1.5 w-1.5 shrink-0 rounded-full bg-brand-500" aria-hidden="true" />
      <span>
        {match ? (
          <>
            <strong className="font-semibold text-gray-900">{match[1]}:</strong> {inline(match[2])}
          </>
        ) : (
          inline(item)
        )}
      </span>
    </li>
  );
}

function FormattedReply({ content }: { content: string }) {
  return (
    <div className="space-y-2.5">
      {toBlocks(content).map((block, index) => {
        if (block.kind === "list")
          return (
            <ul key={index} className="space-y-2">
              {block.items.map((item) => (
                <ListItem key={item} item={item} />
              ))}
            </ul>
          );
        const urdu = URDU.test(block.text);
        return (
          <p
            key={index}
            lang={urdu ? "ur" : "en"}
            dir={urdu ? "rtl" : "ltr"}
            className={`${block.kind === "h" || index === 0 ? "font-semibold text-gray-900" : "text-gray-800"} text-[15px] ${urdu ? "urdu text-right" : ""}`}
          >
            {inline(block.text)}
          </p>
        );
      })}
    </div>
  );
}

/** The assistant's face: the CropDoc leaf on deep green. */
function AssistantAvatar({ size = "sm" }: { size?: "sm" | "lg" }) {
  return (
    <span
      className={`relative flex shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-brand-600 via-brand-800 to-brand-950 shadow-glow ${size === "lg" ? "h-16 w-16" : "h-9 w-9 rounded-xl"}`}
      aria-hidden="true"
    >
      <LeafMark mono className={size === "lg" ? "h-9 w-9" : "h-5 w-5"} />
      <Sparkles className={`absolute text-apricot-300 ${size === "lg" ? "-end-1 -top-1 h-5 w-5" : "-end-1 -top-1 h-3.5 w-3.5"}`} />
    </span>
  );
}

// ------------------------------------------------------------------------------------------------ page
export function AssistantPage() {
  const { t, lang } = useI18n();
  const [params] = useSearchParams();
  const [classId, setClassId] = useState<string | undefined>(params.get("class_id") ?? undefined);
  const [chats, setChats] = useState<Chat[]>(loadChats);
  const [chatId, setChatId] = useState<string>(() => crypto.randomUUID());
  const [turns, setTurns] = useState<Turn[]>([]);
  const [draft, setDraft] = useState(params.get("q") ?? "");
  const [showHistory, setShowHistory] = useState(false);
  const [listening, setListening] = useState(false);
  const recognizer = useRef<Recognition | null>(null);
  const photoInput = useRef<HTMLInputElement>(null);
  const end = useRef<HTMLDivElement>(null);
  const status = useQuery({ queryKey: ["assistant-status"], queryFn: api.assistantStatus, staleTime: 60_000 });
  const context = useQuery({ queryKey: ["disease", classId], queryFn: () => api.disease(classId!), enabled: !!classId });
  const canListen = recognitionClass() !== null;

  // keep this chat on the phone after every change
  useEffect(() => {
    if (!turns.length) return;
    const first = turns.find((x) => x.role === "user")?.content ?? "";
    const chat: Chat = { id: chatId, title: first.slice(0, 60), updatedAt: new Date().toISOString(), turns };
    saveChats([chat, ...loadChats().filter((c) => c.id !== chatId)]);
  }, [turns, chatId]);

  const chat = useMutation({
    mutationFn: (vars: { history: ChatTurn[]; classId?: string }) => api.assistantChat(vars.history.slice(-12), vars.classId),
    onSuccess: (reply) => setTurns((current) => [...current, { role: "assistant", content: reply.reply, reply }]),
  });

  const photo = useMutation({
    mutationFn: async (file: File) => api.predict(await prepareUpload(file), { save: false }),
    onSuccess: (result: PredictResponse) => {
      const scan = { disease: result.disease, crop: result.crop, confidence: result.confidence, status: result.status };
      const usable = result.status === "confident" || result.status === "low_confidence";
      const content = usable
        ? lang === "ur"
          ? `[تصویر کا اسکین] ${result.disease} (${result.crop})، اعتماد ${percent(result.confidence)}۔ مجھے کیا کرنا چاہیے؟`
          : `[Photo scan] ${result.disease} (${result.crop}), confidence ${percent(result.confidence)}. What should I do?`
        : t(result.status === "retake_photo" ? "assistant.photoRetake" : "assistant.photoUnknown");
      const userTurn: Turn = { role: "user", content, scan };
      setTurns((current) => [...current, userTurn]);
      if (usable) {
        setClassId(result.class_id);
        const history = [...turns.map(({ role, content: c }) => ({ role, content: c })), { role: "user" as const, content }];
        chat.mutate({ history, classId: result.class_id });
      }
    },
  });

  useEffect(() => {
    end.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [turns.length, chat.isPending, photo.isPending]);

  function ask(text: string) {
    const question = text.trim();
    if (!question || chat.isPending) return;
    const history = [...turns.map(({ role, content }) => ({ role, content })), { role: "user" as const, content: question.slice(0, 2000) }];
    setTurns((current) => [...current, { role: "user", content: question }]);
    setDraft("");
    chat.mutate({ history, classId });
  }

  function submit(event: FormEvent) {
    event.preventDefault();
    ask(draft);
  }

  function toggleVoice() {
    if (listening) {
      recognizer.current?.stop();
      return;
    }
    const Klass = recognitionClass();
    if (!Klass) return;
    const rec = new Klass();
    rec.lang = lang === "ur" ? "ur-PK" : "en-US";
    rec.interimResults = false;
    rec.onresult = (event) => {
      const said = Array.from(event.results, (r) => r[0]?.transcript ?? "").join(" ").trim();
      if (said) setDraft((current) => (current ? `${current} ${said}` : said));
    };
    rec.onend = () => setListening(false);
    rec.onerror = () => setListening(false);
    recognizer.current = rec;
    setListening(true);
    rec.start();
  }

  function newChat() {
    setChatId(crypto.randomUUID());
    setTurns([]);
    setClassId(undefined);
    setShowHistory(false);
  }

  function openChat(saved: Chat) {
    setChatId(saved.id);
    setTurns(saved.turns);
    setShowHistory(false);
  }

  const ai = status.data?.ai_available;
  const busy = chat.isPending || photo.isPending;
  return (
    <div className="mx-auto max-w-[1320px] animate-fade-in px-4 pt-5 pb-6 lg:px-8 lg:pt-8">
      <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="mb-1 flex items-center gap-1.5 text-xs font-bold tracking-[0.1em] text-brand-600 uppercase">
            <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
            {t("assistant.eyebrow")}
          </p>
          <h1 className="text-[28px] leading-tight font-extrabold tracking-tight text-gray-900 sm:text-4xl">{t("assistant.title")}</h1>
          <p className="mt-1 text-base text-gray-600">{t("assistant.lead")}</p>
        </div>
      </div>
      <div className="grid grid-cols-[minmax(0,1fr)] gap-5 lg:grid-cols-[minmax(0,1fr)_19rem]">
        <section
          className="flex min-h-[70dvh] flex-col overflow-hidden rounded-3xl border border-line bg-white shadow-card lg:h-[calc(100dvh-13rem)] lg:min-h-[34rem]"
          data-testid="assistant"
          aria-label={t("assistant.name")}
        >
          <div className="flex flex-wrap items-center gap-3 border-b border-line bg-gradient-to-r from-white to-brand-50/50 px-4 py-3 sm:px-5">
            <AssistantAvatar />
            <div className="min-w-[10rem] flex-1">
              <p className="font-display font-bold text-gray-900">{t("assistant.name")}</p>
              <p className="flex items-center gap-1.5 truncate text-xs text-gray-500">
                <span className="h-1.5 w-1.5 rounded-full bg-brand-500" aria-hidden="true" />
                {t("assistant.tagline")}
              </p>
            </div>
            {status.data && (
              <span
                className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-bold ring-1 ${ai ? "bg-brand-50 text-brand-800 ring-brand-200" : "bg-gray-50 text-gray-700 ring-line"}`}
                data-testid="assistant-mode"
              >
                {ai ? <Sparkles className="h-3.5 w-3.5" aria-hidden="true" /> : <Database className="h-3.5 w-3.5" aria-hidden="true" />}
                {ai ? t("assistant.modeAi") : t("assistant.modeKb")}
              </span>
            )}
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => {
                  setChats(loadChats()); // read the saved chats when the list is opened
                  setShowHistory((s) => !s);
                }}
                className={`flex h-10 w-10 items-center justify-center rounded-xl transition-colors ${showHistory ? "bg-brand-50 text-brand-800" : "text-gray-600 hover:bg-gray-100"}`}
                aria-label={t("assistant.history")}
                title={t("assistant.history")}
                aria-expanded={showHistory}
                data-testid="chat-history-toggle"
              >
                <History className="h-5 w-5" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={newChat}
                className="flex h-10 items-center gap-1.5 rounded-xl px-2.5 text-sm font-semibold text-gray-700 transition-colors hover:bg-gray-100"
                aria-label={t("assistant.newChat")}
                title={t("assistant.newChat")}
                data-testid="chat-new"
              >
                <Plus className="h-5 w-5" aria-hidden="true" />
                <span className="hidden sm:inline">{t("assistant.newChat")}</span>
              </button>
            </div>
          </div>

          {showHistory && (
            <div className="animate-fade-in border-b border-line bg-gray-50/80 px-4 py-3 sm:px-5" data-testid="chat-history">
              <div className="mb-2 flex items-center justify-between">
                <p className="text-sm font-bold text-gray-900">{t("assistant.history")}</p>
                <div className="flex items-center gap-2">
                  {chats.length > 0 && (
                    <button
                      type="button"
                      onClick={() => {
                        saveChats([]);
                        setChats([]);
                        toast(t("assistant.historyCleared"), "info");
                      }}
                      className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-semibold text-red-700 hover:bg-red-50"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      {t("assistant.clearHistory")}
                    </button>
                  )}
                  <button type="button" onClick={() => setShowHistory(false)} className="rounded-lg p-1 text-gray-500 hover:bg-gray-200" aria-label={t("result.close")}>
                    <X className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              </div>
              {chats.length === 0 ? (
                <p className="rounded-xl bg-white px-3 py-3 text-sm text-gray-600 ring-1 ring-line">{t("assistant.noHistory")}</p>
              ) : (
                <ul className="grid max-h-56 gap-1.5 overflow-y-auto sm:grid-cols-2">
                  {chats.map((c) => (
                    <li key={c.id}>
                      <button
                        type="button"
                        onClick={() => openChat(c)}
                        className={`w-full rounded-xl px-3 py-2 text-start text-sm ring-1 transition-colors ${c.id === chatId ? "bg-brand-50 ring-brand-200" : "bg-white ring-line hover:ring-brand-200"}`}
                        data-testid="chat-history-item"
                      >
                        <span className={`block truncate font-semibold text-gray-900 ${URDU.test(c.title) ? "urdu text-right" : ""}`}>{c.title || "…"}</span>
                        <span className="block text-xs text-gray-500">{new Date(c.updatedAt).toLocaleString(lang === "ur" ? "ur-PK" : "en-GB", { dateStyle: "medium", timeStyle: "short" })}</span>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
              <p className="mt-2 text-xs text-gray-500">{t("assistant.historyPrivacy")}</p>
            </div>
          )}

          <div className="flex-1 space-y-5 overflow-y-auto bg-[radial-gradient(circle_at_top,rgba(226,245,232,0.55),transparent_60%)] px-4 py-5 sm:px-6" aria-live="polite">
            {context.data?.report && (
              <p className="flex flex-wrap items-center gap-2 rounded-2xl border border-brand-200 bg-brand-50 px-3.5 py-2.5 text-sm text-brand-900" data-testid="assistant-context">
                <Leaf className="h-4 w-4 shrink-0" aria-hidden="true" />
                {t("assistant.context")}: <strong>{context.data.report.name.en}</strong>
                <span lang="ur" dir="rtl" className="urdu">({context.data.report.name.ur})</span>
              </p>
            )}
            {turns.length === 0 && (
              <div className="mx-auto flex max-w-2xl flex-col items-center pt-2 text-center sm:pt-6">
                <AssistantAvatar size="lg" />
                <p className="mt-4 font-display text-xl font-bold text-gray-900 sm:text-2xl">{t("assistant.welcome")}</p>
                <p lang="ur" dir="rtl" className="urdu text-lg text-gray-600">آج میں آپ کی فصل کے لیے کیا کر سکتا ہوں؟</p>
                <p className="mt-6 mb-3 flex items-center gap-2 self-start text-sm font-bold text-gray-700">
                  <Lightbulb className="h-4 w-4 text-apricot-500" aria-hidden="true" />
                  {t("assistant.try")}
                </p>
                <div className="grid w-full gap-2.5 sm:grid-cols-2">
                  {SUGGESTIONS.map((q, index) => {
                    const Icon = SUGGESTION_ICONS[index] ?? Sprout;
                    const urdu = URDU.test(q);
                    return (
                      <button
                        key={q}
                        type="button"
                        onClick={() => ask(q)}
                        lang={urdu ? "ur" : "en"}
                        dir={urdu ? "rtl" : "ltr"}
                        className={`group flex items-center gap-3 rounded-2xl border border-line bg-white px-3.5 py-3 text-start text-sm text-gray-800 shadow-sm transition-all hover:-translate-y-0.5 hover:border-brand-300 hover:shadow-card ${urdu ? "urdu" : ""}`}
                        data-testid="assistant-suggestion"
                      >
                        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-700 transition-colors group-hover:bg-brand-700 group-hover:text-white" aria-hidden="true">
                          <Icon className="h-4 w-4" />
                        </span>
                        <span className="flex-1">{q}</span>
                      </button>
                    );
                  })}
                  <button
                    type="button"
                    onClick={() => photoInput.current?.click()}
                    className="group flex items-center gap-3 rounded-2xl border border-dashed border-brand-300 bg-brand-50/50 px-3.5 py-3 text-start text-sm font-semibold text-brand-800 transition-all hover:-translate-y-0.5 hover:bg-brand-50"
                  >
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-brand-700 text-white" aria-hidden="true">
                      <Camera className="h-4 w-4" />
                    </span>
                    {t("assistant.askPhoto")}
                  </button>
                </div>
              </div>
            )}
            {turns.map((turn, index) => {
              const urdu = URDU.test(turn.content);
              const mine = turn.role === "user";
              if (mine)
                return (
                  <div key={index} className="flex animate-fade-up flex-row-reverse gap-2.5" data-testid="chat-user">
                    <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gray-100 text-gray-600 ring-1 ring-line" aria-hidden="true">
                      {turn.scan ? <Camera className="h-4 w-4" /> : <User className="h-4 w-4" />}
                    </span>
                    <div className="max-w-[85%] rounded-2xl rounded-se-md bg-gradient-to-br from-brand-600 to-brand-800 px-4 py-3 text-white shadow-sm">
                      {turn.scan && (
                        <p className="mb-1 flex items-center gap-1 text-[11px] font-bold tracking-wide text-brand-200 uppercase">
                          <Camera className="h-3 w-3" aria-hidden="true" />
                          {t("assistant.photoScanLabel")}
                        </p>
                      )}
                      <p lang={urdu ? "ur" : "en"} dir={urdu ? "rtl" : "ltr"} className={`text-[15px] whitespace-pre-line ${urdu ? "urdu text-right" : ""}`}>
                        {turn.content}
                      </p>
                    </div>
                  </div>
                );
              return (
                <div key={index} className="flex animate-fade-up gap-2.5" data-testid="chat-assistant">
                  <AssistantAvatar />
                  <div className="max-w-[92%] min-w-0 flex-1 rounded-2xl rounded-ss-md border border-line bg-white px-4 py-3.5 shadow-sm sm:max-w-[85%] sm:flex-none">
                    <FormattedReply content={turn.content} />
                    {turn.reply && (
                      <div className="mt-3.5 space-y-2.5 border-t border-line pt-3 text-xs text-gray-600">
                        <p
                          className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 font-bold ring-1 ${turn.reply.mode === "ai" ? "bg-sky-50 text-sky-900 ring-sky-200" : "bg-brand-50 text-brand-800 ring-brand-200"}`}
                          data-testid="answer-source"
                        >
                          {turn.reply.mode === "ai" ? <Sparkles className="h-3 w-3" aria-hidden="true" /> : <BadgeCheck className="h-3 w-3" aria-hidden="true" />}
                          {turn.reply.mode === "ai" ? t("assistant.sourceAi") : t("assistant.sourceKb")}
                        </p>
                        {turn.reply.mode === "knowledge_base" && (
                          <p className="flex items-start gap-1.5" data-testid="assistant-kb-notice">
                            <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                            {turn.reply.notice === "ai_unavailable" ? t("assistant.aiDown") : t("assistant.aiOff")}
                          </p>
                        )}
                        <div className="flex flex-wrap gap-1.5">
                          <ReadAloud text={turn.content} />
                          {turn.reply.related.slice(0, 3).map((item) => (
                            <Link
                              key={`${item.kind}-${item.id}`}
                              to={relatedLink(item)}
                              className="inline-flex items-center gap-1 rounded-full bg-white px-2.5 py-1 font-semibold text-brand-800 ring-1 ring-brand-200 transition-colors hover:bg-brand-50"
                            >
                              <BookOpen className="h-3 w-3" aria-hidden="true" />
                              {(lang === "ur" || turn.reply?.language === "ur") && item.title.ur ? item.title.ur : item.title.en}
                            </Link>
                          ))}
                        </div>
                        {turn.reply.sources.length > 0 && (
                          <details>
                            <summary className="cursor-pointer font-semibold text-gray-700">{t("assistant.sources")}</summary>
                            <ul className="mt-1 space-y-0.5">
                              {turn.reply.sources.map((url) => (
                                <li key={url}>
                                  <a href={url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 break-all underline latin">
                                    {url.replace(/^https?:\/\//, "").slice(0, 60)}
                                    <ExternalLink className="h-3 w-3 shrink-0" aria-hidden="true" />
                                  </a>
                                </li>
                              ))}
                            </ul>
                          </details>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
            {busy && (
              <div className="flex animate-fade-in gap-2.5" data-testid="assistant-thinking">
                <AssistantAvatar />
                <div className="flex items-center gap-3 rounded-2xl rounded-ss-md border border-line bg-white px-4 py-3 shadow-sm">
                  <span className="animate-typing flex items-center gap-1" aria-hidden="true">
                    <span className="h-2 w-2 rounded-full bg-brand-500" />
                    <span className="h-2 w-2 rounded-full bg-brand-500" />
                    <span className="h-2 w-2 rounded-full bg-brand-500" />
                  </span>
                  <span className="text-sm text-gray-600">{photo.isPending ? t("assistant.scanning") : t("assistant.thinking")}</span>
                </div>
              </div>
            )}
            {chat.error != null && <ErrorBanner error={chat.error} />}
            {photo.error != null && <ErrorBanner error={photo.error} />}
            <div ref={end} />
          </div>

          <form onSubmit={submit} className="sticky bottom-[calc(4.5rem+env(safe-area-inset-bottom))] z-10 border-t border-line bg-white p-3 sm:p-4 lg:static">
            <label className="sr-only" htmlFor="assistant-input">
              {t("assistant.placeholder")}
            </label>
            <div className="flex items-end gap-1.5 rounded-2xl border border-gray-300 bg-white p-1.5 shadow-sm transition-colors focus-within:border-brand-500 focus-within:ring-4 focus-within:ring-brand-100 sm:gap-2">
              <button
                type="button"
                onClick={() => photoInput.current?.click()}
                disabled={photo.isPending}
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-gray-600 transition-colors hover:bg-brand-50 hover:text-brand-800"
                aria-label={t("assistant.askPhoto")}
                title={t("assistant.askPhoto")}
                data-testid="assistant-photo"
              >
                <Camera className="h-5 w-5" aria-hidden="true" />
              </button>
              <textarea
                id="assistant-input"
                value={draft}
                onChange={(event) => setDraft(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === "Enter" && !event.shiftKey) {
                    event.preventDefault();
                    ask(draft);
                  }
                }}
                rows={1}
                maxLength={2000}
                dir={URDU.test(draft) ? "rtl" : "auto"}
                placeholder={listening ? t("assistant.listening") : t("assistant.placeholder")}
                className={`max-h-40 min-h-11 min-w-0 flex-1 resize-none bg-transparent px-1 py-2.5 text-base [field-sizing:content] placeholder:text-gray-400 focus:outline-none ${URDU.test(draft) ? "urdu" : ""}`}
                data-testid="assistant-input"
              />
              {canListen && (
                <button
                  type="button"
                  onClick={toggleVoice}
                  className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl transition-colors ${listening ? "animate-pulse bg-red-50 text-red-700 ring-1 ring-red-300" : "text-gray-600 hover:bg-brand-50 hover:text-brand-800"}`}
                  aria-label={listening ? t("assistant.stopVoice") : t("assistant.voice")}
                  aria-pressed={listening}
                  data-testid="assistant-voice"
                >
                  {listening ? <MicOff className="h-5 w-5" aria-hidden="true" /> : <Mic className="h-5 w-5" aria-hidden="true" />}
                </button>
              )}
              <button
                type="submit"
                disabled={!draft.trim() || chat.isPending}
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-brand-700 text-white shadow-sm transition-all hover:bg-brand-800 hover:shadow-glow active:scale-95 disabled:bg-gray-200 disabled:text-gray-400 disabled:shadow-none"
                aria-label={t("assistant.send")}
                data-testid="assistant-send"
              >
                <Send className="h-5 w-5 rtl:rotate-180" aria-hidden="true" />
              </button>
            </div>
            <p className="mt-2 hidden px-1 text-[11px] text-gray-400 sm:block">{t("assistant.inputHint")}</p>
          </form>
          <input
            ref={photoInput}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            className="hidden"
            data-testid="assistant-photo-input"
            onChange={(event) => {
              const file = event.target.files?.[0];
              event.target.value = "";
              if (file && !checkFile(file)) photo.mutate(file);
            }}
          />
        </section>

        <aside className="space-y-4">
          <Card className="!p-0 overflow-hidden">
            <div className="relative isolate h-28 overflow-hidden bg-brand-900">
              <img src={PHOTOS.sowing.src} alt="" loading="lazy" decoding="async" className="absolute inset-0 -z-10 h-full w-full object-cover" />
              <div className="photo-fade-bottom absolute inset-0 -z-10" aria-hidden="true" />
              <p className="absolute start-4 bottom-3 font-display font-bold text-white">{t("assistant.howTitle")}</p>
            </div>
            <ul className="space-y-2.5 p-4">
              {["assistant.how1", "assistant.how2", "assistant.how3", "assistant.how4"].map((key, index) => (
                <li key={key} className="flex items-start gap-2.5 text-sm text-gray-700">
                  <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-brand-100 text-[11px] font-bold text-brand-800 latin">{index + 1}</span>
                  {t(key)}
                </li>
              ))}
            </ul>
          </Card>
          {status.data && (
            <Card className="!p-4 text-xs leading-relaxed text-gray-600" data-testid="assistant-privacy">
              <p className="mb-1.5 flex items-center gap-1.5 text-sm font-bold text-gray-900">
                <ShieldCheck className="h-4 w-4 text-brand-600" aria-hidden="true" />
                {t("assistant.privacyTitle")}
              </p>
              <p>{status.data.privacy.en}</p>
              <p lang="ur" dir="rtl" className="urdu mt-1 text-right">{status.data.privacy.ur}</p>
              {canListen && <p className="mt-2">{t("assistant.voicePrivacy")}</p>}
            </Card>
          )}
          <Disclaimer />
        </aside>
      </div>
    </div>
  );
}
