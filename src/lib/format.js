// Small display helpers shared by pages.

export function formatMoney(amount) {
  // 1500000 -> "1 500 000"
  return String(amount).replace(/\B(?=(\d{3})+(?!\d))/g, " ");
}

// Reads a positive integer id from a route param or form field, or null.
export function toId(value) {
  const n = Number(value);
  return Number.isInteger(n) && n > 0 ? n : null;
}

// Shortens text to `max` characters without cutting an emoji in half
// (String.slice counts UTF-16 halves; a half emoji breaks the page).
export function cut(text, max) {
  const value = String(text ?? "");
  return value.length <= max ? value : Array.from(value).slice(0, max).join("");
}
