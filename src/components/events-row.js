import Icon from "@/components/icons";

const KIND_STYLE = {
  free_lesson: { strip: "from-accent/25 to-accent/5", badge: "bg-accent text-on-primary", icon: "book" },
  event: { strip: "from-secondary/25 to-secondary/5", badge: "bg-secondary text-on-primary", icon: "spark" },
};

// Upcoming events and free lessons as a sideways row of cards (one column grid
// on wide screens). `action` toggles "I'm going"; `labels` are translated texts.
export default function EventsRow({ events, labels, action }) {
  return (
    <div className="-mx-4 flex snap-x scroll-px-4 gap-3 overflow-x-auto px-4 pb-1 [scrollbar-width:none] sm:mx-0 sm:grid sm:grid-cols-2 sm:overflow-visible sm:px-0 lg:grid-cols-3">
      {events.map((e) => {
        const style = KIND_STYLE[e.kind];
        const [date, time] = e.starts_at.split(" ");
        const left = e.capacity != null ? Math.max(e.capacity - e.signup_count, 0) : null;
        return (
          <article key={e.id} className="flex w-[16.5rem] shrink-0 snap-start flex-col overflow-hidden rounded-2xl bg-surface shadow-sm ring-1 ring-line sm:w-auto">
            <div className={`relative h-28 bg-gradient-to-br ${style.strip}`}>
              {e.image_path ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={`/promo-image/${e.image_path}`} alt="" className="h-full w-full object-cover" />
              ) : (
                <Icon name={style.icon} className="absolute bottom-3 right-4 h-14 w-14 text-fg/15" strokeWidth={1.4} />
              )}
              <div className="absolute left-3 top-3 flex h-14 w-12 flex-col items-center justify-center rounded-xl bg-surface text-center shadow-md ring-1 ring-line">
                <span className="text-xl font-extrabold leading-none">{Number(date.slice(8))}</span>
                <span className="text-[11px] font-medium uppercase text-muted">{labels.monthShort(date)}</span>
              </div>
              <span className={`absolute right-3 top-3 rounded-full px-2 py-0.5 text-xs font-semibold ${style.badge}`}>{labels.kinds[e.kind]}</span>
            </div>
            <div className="flex flex-1 flex-col gap-1.5 p-3.5">
              <h3 className="line-clamp-2 font-semibold leading-snug">{e.title}</h3>
              <p className="flex items-center gap-1 text-sm text-muted">
                <Icon name="clock" className="h-4 w-4 shrink-0" />
                {labels.weekday(date)}, {time}
              </p>
              {e.place && (
                <p className="flex items-center gap-1 text-sm text-muted">
                  <Icon name="mapPin" className="h-4 w-4 shrink-0" />
                  <span className="truncate">{e.place}</span>
                </p>
              )}
              {e.description && <p className="line-clamp-2 text-sm">{e.description}</p>}
              <div className="mt-auto flex items-center justify-between gap-2 pt-2">
                <span className={`text-xs ${left === 0 ? "font-semibold text-danger" : "text-muted"}`}>
                  {left === null ? labels.going(e.signup_count) : left === 0 ? labels.full : labels.seatsLeft(left)}
                </span>
                {action && (
                  <form action={action}>
                    <input type="hidden" name="event_id" value={e.id} />
                    {e.going ? (
                      <button title={labels.cancel} className="inline-flex items-center gap-1 rounded-lg bg-success-soft px-3 py-1.5 text-sm font-semibold text-success hover:opacity-80">
                        <Icon name="check" className="h-4 w-4" strokeWidth={2.4} />
                        {labels.signedUp}
                      </button>
                    ) : (
                      <button disabled={left === 0} className="rounded-lg bg-primary px-3 py-1.5 text-sm font-semibold text-on-primary hover:bg-primary-hover disabled:opacity-40">
                        {labels.signUp}
                      </button>
                    )}
                  </form>
                )}
              </div>
            </div>
          </article>
        );
      })}
    </div>
  );
}
