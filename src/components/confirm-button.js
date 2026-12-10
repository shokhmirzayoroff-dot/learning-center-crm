"use client";

// Submit button that asks "Are you sure?" first (the phone's own dialog), so a
// stray tap on a small "Remove" / "Delete" button on a phone does not remove anything.
export default function ConfirmButton({ message, children, ...props }) {
  return (
    <button
      type="submit"
      {...props}
      onClick={(event) => {
        // No message: an ordinary submit button (e.g. "Activate" needs no question).
        if (message && !window.confirm(message)) event.preventDefault();
      }}
    >
      {children}
    </button>
  );
}
