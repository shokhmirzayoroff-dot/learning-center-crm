"use client";

import Form from "next/form";
import { usePathname } from "next/navigation";

// Filter / search form (GET) for the current page. next/form changes the URL like a
// link: no full page load and no jump to the top, so the page just shows the new results.
export default function GetForm({ children, ...props }) {
  const pathname = usePathname();
  return (
    <Form action={pathname} scroll={false} {...props}>
      {children}
    </Form>
  );
}
