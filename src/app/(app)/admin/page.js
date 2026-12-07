import { requireUser } from "@/lib/auth";
import { countDebts, countGroups, countUsersByRole, currentMonth } from "@/lib/dashboard";
import StatCard from "@/components/stat-card";

export const metadata = { title: "Admin · Learning Center CRM" };

export default async function AdminPage() {
  // super_admin can open every admin page too.
  const user = await requireUser(["admin", "super_admin"]);
  const users = countUsersByRole();
  const month = currentMonth();

  return (
    <div className="space-y-6">
      <h1 className="text-xl font-semibold">Welcome, {user.full_name}</h1>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <StatCard label="Students" value={users.student ?? 0} />
        <StatCard label="Teachers" value={users.teacher ?? 0} />
        <StatCard label="Groups" value={countGroups()} />
        <StatCard label={`Debts (${month})`} value={countDebts(month)} />
      </div>
      <p className="text-sm text-zinc-600">Students, groups and payments are coming in the next phases.</p>
    </div>
  );
}
