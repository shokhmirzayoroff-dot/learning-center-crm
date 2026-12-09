// Simple page-by-page lists for long screens (users, payments).
// The full list is cheap to read from SQLite; sending it all to a phone is not,
// so only one page of rows is rendered.
export const PAGE_SIZE = 50;

// Rows of page `value` (1-based, from the URL) plus what the pager needs.
export function paginate(rows, value, size = PAGE_SIZE) {
  const pages = Math.max(1, Math.ceil(rows.length / size));
  const page = Math.min(Math.max(Number.parseInt(value, 10) || 1, 1), pages);
  const start = (page - 1) * size;
  return {
    items: rows.slice(start, start + size),
    page,
    pages,
    total: rows.length,
    from: rows.length ? start + 1 : 0,
    to: Math.min(start + size, rows.length),
  };
}
