import { requireUser } from "@/lib/auth";
import { countGroups, countUsersByRole } from "@/lib/dashboard";
import StatCard from "@/components/stat-card";

export const metadata = { title: "Super admin · Learning Center CRM" };

export default async function SuperAdminPage() {
  const user = await requireUser(["super_admin"]);
  const users = countUsersByRole();

  return (
    <div className="space-y-6">
      <h1 className="text-xl font-semibold">Welcome, {user.full_name}</h1>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <StatCard label="Admins" value={users.admin ?? 0} />
        <StatCard label="Teachers" value={users.teacher ?? 0} />
        <StatCard label="Students" value={users.student ?? 0} />
        <StatCard label="Groups" value={countGroups()} />
      </div>
      <p className="text-sm text-zinc-600">Managing admins is coming in the next phase.</p>
    </div>
  );
}
