import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { homeForRole } from "@/lib/auth/roles";
import LoginForm from "./login-form";

export const metadata = { title: "Sign in · Learning Center CRM" };

export default async function LoginPage() {
  const user = await getCurrentUser();
  if (user) redirect(homeForRole(user.role));

  return (
    <main className="flex flex-1 items-center justify-center p-4">
      <div className="w-full max-w-sm rounded-2xl bg-white p-6 shadow-sm ring-1 ring-zinc-200 sm:p-8">
        <h1 className="text-xl font-semibold">Learning Center CRM</h1>
        <p className="mt-1 text-sm text-zinc-600">Sign in with the account given by your administrator.</p>
        <LoginForm />
      </div>
    </main>
  );
}
