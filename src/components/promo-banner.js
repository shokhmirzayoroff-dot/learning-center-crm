import Link from "next/link";
import Icon from "@/components/icons";
import { BRAND } from "@/config/brand";
import { formatMoney } from "@/lib/format";

// One home banner. `labels` are translated texts (kinds, button labels, chips),
// `action` is an optional form action for "I'm interested" on new-group banners.
export default function PromoBanner({ promo, labels, action }) {
  const isGroup = promo.kind === "new_group" && promo.group_id;
  const days = [...new Set((promo.schedule ?? []).map((s) => s.weekday))].map((d) => labels.weekdays[d]).join(", ");
  const time = promo.schedule?.[0] ? `${promo.schedule[0].start_time}` : null;
  const chips = isGroup
    ? [
        promo.group_teacher && { icon: "user", text: promo.group_teacher },
        days && { icon: "calendar", text: time ? `${days} · ${time}` : days },
        promo.group_start && { icon: "clock", text: labels.starts(promo.group_start) },
        promo.group_fee > 0 && { icon: "wallet", text: labels.fee(formatMoney(promo.group_fee)) },
      ].filter(Boolean)
    : [];
  const external = promo.link_url?.startsWith("https://");

  return (
    <article className={`promo-${promo.theme} relative flex min-h-[11.5rem] overflow-hidden rounded-3xl text-white shadow-lg shadow-primary/15`}>
      {/* Decoration: a picture, or a big icon with soft shapes and the brand mark */}
      {promo.image_path ? (
        <div aria-hidden="true" className="absolute inset-y-0 right-0 w-[45%]">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={`/promo-image/${promo.image_path}`} alt="" className="h-full w-full object-cover" />
          <div className="absolute inset-0 bg-gradient-to-r from-black/45 via-black/10 to-transparent" />
        </div>
      ) : (
        <div aria-hidden="true" className="pointer-events-none absolute inset-y-0 right-0 w-[42%]">
          <div className="absolute -right-10 -top-10 h-44 w-44 rounded-full bg-white/10" />
          <div className="absolute -bottom-12 right-10 h-32 w-32 rounded-full border-[10px] border-white/10" />
          <span className="absolute bottom-2 right-3 text-6xl font-black tracking-tighter text-white/10">{BRAND.mark}</span>
          <span className={`promo-float absolute right-5 flex items-center justify-center rounded-3xl bg-white/20 shadow-xl ring-1 ring-white/30 backdrop-blur-sm ${isGroup ? "top-5 h-16 w-16" : "top-1/2 h-20 w-20 -translate-y-1/2"}`}>
            <Icon name={promo.art} className={isGroup ? "h-8 w-8" : "h-10 w-10"} strokeWidth={1.7} />
          </span>
        </div>
      )}

      <div className={`relative flex w-full flex-col p-5 sm:p-6 ${isGroup && !promo.image_path ? "" : "pr-[38%] sm:pr-[40%]"}`}>
        <div className="mb-2 flex items-center gap-2 text-xs font-semibold uppercase tracking-wide">
          <span className="rounded-md bg-white px-1.5 py-0.5 font-black text-indigo-900">{BRAND.mark}</span>
          <span className="text-white/85">{labels.kinds[promo.kind]}</span>
        </div>
        <div className={isGroup && !promo.image_path ? "pr-20" : ""}>
          <h3 className="text-xl font-extrabold leading-tight sm:text-2xl">{promo.title}</h3>
          {promo.subtitle && <p className="mt-1 text-sm text-white/85">{promo.subtitle}</p>}
        </div>
        {chips.length > 0 && (
          <ul className="mt-2 flex flex-wrap gap-1.5 text-xs">
            {chips.map((c) => (
              <li key={c.text} className="inline-flex items-center gap-1 rounded-full bg-black/20 px-2 py-0.5">
                <Icon name={c.icon} className="h-3.5 w-3.5" />
                {c.text}
              </li>
            ))}
          </ul>
        )}
        <div className="mt-auto pt-3">
          {isGroup && action ? (
            promo.interested ? (
              <span className="inline-flex items-center gap-1.5 rounded-xl bg-white/20 px-3.5 py-2 text-sm font-semibold ring-1 ring-white/40">
                <Icon name="check" className="h-4 w-4" strokeWidth={2.4} />
                {labels.interested}
              </span>
            ) : (
              <form action={action}>
                <input type="hidden" name="promo_id" value={promo.id} />
                <button className="inline-flex items-center gap-1.5 rounded-xl bg-white px-3.5 py-2 text-sm font-semibold text-indigo-900 shadow-sm hover:bg-white/90 active:scale-[0.98]">
                  {labels.interest}
                  <Icon name="chevronRight" className="h-4 w-4" strokeWidth={2.4} />
                </button>
              </form>
            )
          ) : promo.link_url ? (
            <Link
              href={promo.link_url}
              {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
              className="inline-flex items-center gap-1.5 rounded-xl bg-white px-3.5 py-2 text-sm font-semibold text-indigo-900 shadow-sm hover:bg-white/90 active:scale-[0.98]"
            >
              {promo.link_label || labels.more}
              <Icon name="chevronRight" className="h-4 w-4" strokeWidth={2.4} />
            </Link>
          ) : null}
        </div>
      </div>
    </article>
  );
}
