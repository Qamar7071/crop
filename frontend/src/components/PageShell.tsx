import type { ReactNode } from "react";

/* Page header (title, lead, actions, optional photo) + content container used by every inner page. */
export function PageShell({
  title,
  lead,
  children,
  actions,
  eyebrow,
  image,
}: {
  title: string;
  lead?: string;
  children: ReactNode;
  actions?: ReactNode;
  eyebrow?: string;
  /** Optional real photo shown in a banner behind the title (path under /photos). */
  image?: string;
}) {
  return (
    <div className="min-h-[60vh] animate-fade-in">
      <div className="mx-auto max-w-[1320px] px-4 pt-5 pb-5 lg:px-8 lg:pt-8">
        {image ? (
          <div className="relative isolate overflow-hidden rounded-3xl bg-brand-950 shadow-lift">
            <img src={image} alt="" className="absolute inset-0 -z-10 h-full w-full object-cover" loading="eager" decoding="async" />
            <div className="photo-fade-side absolute inset-0 -z-10" aria-hidden="true" />
            <div className="flex min-h-[200px] flex-wrap items-end justify-between gap-4 px-6 py-7 sm:min-h-[220px] sm:px-10 sm:py-9">
              <div className="max-w-2xl">
                {eyebrow && <p className="mb-2 text-xs font-bold tracking-[0.1em] text-brand-300 uppercase">{eyebrow}</p>}
                <h1 className="text-3xl font-extrabold tracking-tight text-white sm:text-4xl">{title}</h1>
                {lead && <p className="mt-2 text-base text-white/85 sm:text-lg">{lead}</p>}
              </div>
              {actions}
            </div>
          </div>
        ) : (
          <div className="flex flex-wrap items-end justify-between gap-4 border-b border-line pb-5">
            <div className="max-w-3xl">
              {eyebrow && <p className="mb-1.5 text-xs font-bold tracking-[0.1em] text-brand-600 uppercase">{eyebrow}</p>}
              <h1 className="text-[28px] leading-tight font-extrabold tracking-tight text-gray-900 sm:text-4xl">{title}</h1>
              {lead && <p className="mt-2 text-base text-gray-600 sm:text-lg">{lead}</p>}
            </div>
            {actions}
          </div>
        )}
      </div>
      <div className="mx-auto max-w-[1320px] space-y-5 px-4 pb-6 lg:px-8">{children}</div>
    </div>
  );
}
