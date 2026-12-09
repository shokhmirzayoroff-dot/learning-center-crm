import { activePromos, upcomingEvents } from "@/lib/promos";
import { eventSignupAction, promoInterestAction } from "@/lib/promo-actions";
import PromoBanner from "@/components/promo-banner";
import PromoCarousel from "@/components/promo-carousel";
import EventsRow from "@/components/events-row";
import { SectionTitle } from "@/components/home";

export function promoLabels(t) {
  return {
    kinds: { ad: t("promos.kinds.ad"), new_group: t("promos.kinds.new_group"), offer: t("promos.kinds.offer") },
    weekdays: Object.fromEntries([1, 2, 3, 4, 5, 6, 7].map((d) => [d, t(`weekdaysShort.${d}`)])),
    starts: (date) => t("promos.starts", { date }),
    fee: (amount) => t("promos.fee", { amount }),
    interest: t("promos.interest"),
    interested: t("promos.interested"),
    more: t("promos.more"),
  };
}

export function eventLabels(t) {
  return {
    kinds: { free_lesson: t("events.kinds.free_lesson"), event: t("events.kinds.event") },
    monthShort: (date) => t(`monthsShort.${Number(date.slice(5, 7))}`),
    weekday: (date) => t(`weekdays.${new Date(`${date}T00:00:00Z`).getUTCDay() || 7}`),
    seatsLeft: (count) => t("events.seatsLeft", { count }),
    going: (count) => t("events.goingCount", { count }),
    full: t("events.full"),
    signUp: t("events.signUp"),
    signedUp: t("events.signedUp"),
    cancel: t("events.cancel"),
  };
}

// Banner carousel for the top of a home screen (nothing when there are no banners).
export function HomePromos({ user, t }) {
  const promos = activePromos(user.id);
  if (promos.length === 0) return null;
  const labels = promoLabels(t);
  return (
    <PromoCarousel label={t("promos.carousel")}>
      {promos.map((p) => (
        <PromoBanner key={p.id} promo={p} labels={labels} action={promoInterestAction} />
      ))}
    </PromoCarousel>
  );
}

// "Events and free lessons" row for a home screen (nothing when there are none).
export function HomeEvents({ user, t }) {
  const events = upcomingEvents({ userId: user.id });
  if (events.length === 0) return null;
  return (
    <section className="space-y-3">
      <SectionTitle title={t("events.homeTitle")} />
      <EventsRow events={events} labels={eventLabels(t)} action={eventSignupAction} />
    </section>
  );
}
