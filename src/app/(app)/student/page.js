import { requireUser } from "@/lib/auth";
import { currentMonth, studentGroups } from "@/lib/dashboard";

export const metadata = { title: "Student · Learning Center CRM" };

const PAYMENT_BADGE = {
  paid: "bg-green-50 text-green-700",
  debt: "bg-red-50 text-red-700",
};

export default async function StudentPage() {
  const user = await requireUser(["student"]);
  const month = currentMonth();
  const groups = studentGroups(user.id, month);

  return (
    <div className="space-y-6">
      <h1 className="text-xl font-semibold">Welcome, {user.full_name}</h1>
      <section>
        <h2 className="mb-2 font-medium">My groups</h2>
        {groups.length === 0 ? (
          <p className="text-sm text-zinc-600">You are not in any group yet.</p>
        ) : (
          <ul className="divide-y divide-zinc-200 rounded-xl bg-white shadow-sm ring-1 ring-zinc-200">
            {groups.map((g) => (
              <li key={g.id} className="flex items-center justify-between gap-3 px-4 py-3">
                <div>
                  <div>{g.name}</div>
                  {g.teacher && <div className="text-sm text-zinc-600">{g.teacher}</div>}
                </div>
                <span
                  className={`rounded-full px-2.5 py-1 text-xs font-medium ${
                    PAYMENT_BADGE[g.payment_status] ?? "bg-zinc-100 text-zinc-600"
                  }`}
                >
                  {month}: {g.payment_status ?? "no record"}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>
      <p className="text-sm text-zinc-600">Schedule, attendance, homework and grades are coming in later phases.</p>
    </div>
  );
}
