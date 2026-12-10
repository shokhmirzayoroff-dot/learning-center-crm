// Round profile photo, or initials on a theme-colour gradient when there is no photo.
const SIZES = { sm: "h-8 w-8 text-xs", md: "h-12 w-12 text-base", lg: "h-24 w-24 text-2xl" };

export default function Avatar({ user, size = "md" }) {
  const initials = user.full_name
    .split(/\s+/)
    // "Ali (ota-ona)" -> "A", not "A(": only words that start with a letter or digit.
    .map((w) => w.replace(/^[^\p{L}\p{N}]+/u, ""))
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0].toUpperCase())
    .join("");

  if (user.photo_path) {
    return (
      // eslint-disable-next-line @next/next/no-img-element -- private, auth-protected image
      <img
        src={`/avatar/${user.id}?v=${encodeURIComponent(user.photo_path)}`}
        alt={user.full_name}
        className={`${SIZES[size]} shrink-0 rounded-full object-cover ring-2 ring-surface`}
      />
    );
  }
  return (
    <span
      aria-hidden="true"
      className={`${SIZES[size]} flex shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-primary via-secondary to-accent font-semibold text-on-primary ring-2 ring-surface`}
    >
      {initials}
    </span>
  );
}
