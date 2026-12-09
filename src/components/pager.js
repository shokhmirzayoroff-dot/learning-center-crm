import Link from "next/link";
import Icon from "@/components/icons";

// "1–50 / 873" with ‹ › links. Keeps the other URL filters (params) as they are.
export default function Pager({ paging, params, basePath, labels }) {
  if (paging.pages <= 1) return null;
  const href = (page) => {
    const query = new URLSearchParams();
    for (const [key, value] of Object.entries(params)) {
      if (key !== "page" && value) query.set(key, String(value));
    }
    if (page > 1) query.set("page", String(page));
    const text = query.toString();
    return text ? `${basePath}?${text}` : basePath;
  };
  const button = "flex size-10 items-center justify-center rounded-full bg-surface ring-1 ring-line";

  return (
    <nav aria-label={labels.pages} className="mt-4 flex items-center justify-between gap-3 rounded-xl bg-primary-soft/60 px-3 py-2 ring-1 ring-primary/20">
      {paging.page > 1 ? (
        <Link href={href(paging.page - 1)} aria-label={labels.prev} className={`${button} hover:bg-soft`}>
          <Icon name="chevronLeft" />
        </Link>
      ) : (
        <span className={`${button} opacity-40`}><Icon name="chevronLeft" /></span>
      )}
      <span className="text-sm">
        <span className="font-medium">{paging.from}–{paging.to}</span>
        <span className="text-muted"> / {paging.total} · {labels.page(paging.page, paging.pages)}</span>
      </span>
      {paging.page < paging.pages ? (
        <Link href={href(paging.page + 1)} aria-label={labels.next} className={`${button} hover:bg-soft`}>
          <Icon name="chevronRight" />
        </Link>
      ) : (
        <span className={`${button} opacity-40`}><Icon name="chevronRight" /></span>
      )}
    </nav>
  );
}

// Translated labels for <Pager>, from getT().
export function pagerLabels(t) {
  return {
    pages: t("common.pages"),
    prev: t("common.prevPage"),
    next: t("common.nextPage"),
    page: (page, pages) => t("common.pageOf", { page, pages }),
  };
}
