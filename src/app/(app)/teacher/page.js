import { requireUser } from "@/lib/auth";
import { teacherGroups } from "@/lib/dashboard";

export const metadata = { title: "Teacher · Learning Center CRM" };

export default async function TeacherPage() {
  const user = await requireUser(["teacher"]);
  const groups = teacherGroups(user.id);

  return (
    <div className="space-y-6">
      <h1 className="text-xl font-semibold">Welcome, {user.full_name}</h1>
      <section>
        <h2 className="mb-2 font-medium">My groups</h2>
        {groups.length === 0 ? (
          <p className="text-sm text-zinc-600">No groups assigned yet.</p>
        ) : (
          <ul className="divide-y divide-zinc-200 rounded-xl bg-white shadow-sm ring-1 ring-zinc-200">
            {groups.map((g) => (
              <li key={g.id} className="flex justify-between px-4 py-3">
                <span>{g.name}</span>
                <span className="text-sm text-zinc-600">{g.students} students</span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
