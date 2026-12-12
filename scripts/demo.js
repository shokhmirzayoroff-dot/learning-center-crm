// Usage: npm run demo            (only into an empty database)
//        npm run demo -- --force (wipes everything except the super_admin first)
//
// Fills the database with a realistic demo learning center:
// 2 admins, 30 teachers, 60 groups, ~800 students, 6 months of payments,
// 8 weeks of attendance, weekly homework with grades and a few notifications.
// Every demo account has the password DEMO_PASSWORD below.
import bcrypt from "bcryptjs";
import { initDb, phoneKey } from "../src/lib/db/index.js";
import { today, currentMonth, shiftMonth } from "../src/lib/dates.js";

const DEMO_PASSWORD = "demo12345";
const COUNTS = { admins: 2, teachers: 30, groups: 60, students: 800, leftStudents: 40 };
const MONTHS = 6; // payment history, current month included
const WEEKS = 8; // attendance + homework history

// Small seeded random generator: the same data on every run.
let seed = 20261209;
function rand() {
  seed = (seed * 1664525 + 1013904223) % 4294967296;
  return seed / 4294967296;
}
const pick = (list) => list[Math.floor(rand() * list.length)];
const chance = (p) => rand() < p;
const between = (min, max) => min + Math.floor(rand() * (max - min + 1));

const MALE = ["Aziz", "Bobur", "Doniyor", "Elyor", "Farrux", "Jasur", "Javohir", "Sardor", "Sherzod", "Shoxrux",
  "Otabek", "Ulug'bek", "Akmal", "Bekzod", "Dilshod", "Islom", "Jamshid", "Kamron", "Mirjalol", "Nodir",
  "Ravshan", "Sanjar", "Temur", "Umid", "Xurshid", "Abdulloh", "Muhammadali", "Asadbek", "Behruz", "Firdavs"];
const FEMALE = ["Madina", "Malika", "Dilnoza", "Gulnora", "Nilufar", "Sevara", "Shahnoza", "Zarina", "Kamola", "Mohira",
  "Nodira", "Feruza", "Laylo", "Munisa", "Durdona", "Sabina", "Gulsanam", "Ozoda", "Rayhona", "Zilola",
  "Aziza", "Charos", "Diyora", "E'zoza", "Hilola", "Iroda", "Mubina", "Nigora", "Sitora", "Yulduz"];
const SURNAMES = ["Karimov", "Rahimov", "Yusupov", "Aliyev", "Tursunov", "Ismoilov", "Qodirov", "Nazarov", "Saidov",
  "Ergashev", "Abdullayev", "Hasanov", "Mirzayev", "Sobirov", "Xolmatov", "Jo'rayev", "Normatov", "Usmonov",
  "Valiyev", "Zokirov", "Rustamov", "Sharipov", "Toshmatov", "Umarov", "Fayzullayev", "Raximberdiyev", "Olimov",
  "Qurbonov", "Boboyev", "Haydarov"];
const STREETS = ["Amir Temur", "Navoiy", "Bobur", "Mustaqillik", "Shota Rustaveli", "Chilonzor", "Yunusobod",
  "Mirzo Ulug'bek", "Sergeli", "Olmazor"];

// Subject, monthly fee (so'm), homework titles.
const SUBJECTS = [
  ["English Beginner", 450000, ["Present Simple", "Vocabulary: family", "Reading: my day", "Write 10 sentences"]],
  ["English Elementary", 500000, ["Past Simple", "Listening task", "Irregular verbs", "Essay: weekend"]],
  ["IELTS", 800000, ["Writing Task 1", "Writing Task 2", "Reading test", "Listening section 3"]],
  ["Rus tili", 400000, ["Падежи", "Чтение текста", "Диктант", "Глаголы движения"]],
  ["Matematika", 450000, ["Kasrlar", "Tenglamalar", "Foizlar", "Geometriya: uchburchak"]],
  ["Fizika", 450000, ["Nyuton qonunlari", "Tezlik masalalari", "Elektr toki", "Laboratoriya hisoboti"]],
  ["Kimyo", 450000, ["Davriy jadval", "Reaksiyalar", "Moddalar massasi", "Test 20 savol"]],
  ["Dasturlash (Python)", 700000, ["Loops", "Functions", "Lists", "Mini project"]],
  ["Web dasturlash", 750000, ["HTML forms", "CSS flexbox", "JavaScript DOM", "Landing page"]],
  ["Koreys tili", 550000, ["Hangul", "So'z yodlash", "Grammatika 1", "Dialog"]],
  ["Arab tili", 400000, ["Harflar", "O'qish mashqi", "So'zlar", "Yozuv mashqi"]],
  ["SAT Math", 900000, ["Algebra set", "Practice test", "Word problems", "Data analysis"]],
];
const LEVELS = ["A", "B", "C", "D", "E"];
// [weekdays, start, end]: 1 = Monday ... 7 = Sunday
const SLOTS = [
  [[1, 3, 5], "08:30", "10:00"], [[1, 3, 5], "10:00", "11:30"], [[1, 3, 5], "14:00", "15:30"],
  [[1, 3, 5], "16:00", "17:30"], [[1, 3, 5], "18:00", "19:30"], [[2, 4, 6], "08:30", "10:00"],
  [[2, 4, 6], "10:00", "11:30"], [[2, 4, 6], "14:00", "15:30"], [[2, 4, 6], "16:00", "17:30"],
  [[2, 4, 6], "18:00", "19:30"], [[6, 7], "10:00", "12:00"], [[6, 7], "14:00", "16:00"],
];
const METHODS = [["cash", 40], ["card", 20], ["click", 18], ["payme", 15], ["transfer", 6], ["other", 1]];

function method() {
  let n = rand() * 100;
  for (const [name, weight] of METHODS) {
    if ((n -= weight) < 0) return name;
  }
  return "cash";
}

const phone = () => `+99890${String(between(1000000, 9999999))}`;

function person() {
  const male = chance(0.5);
  const surname = pick(SURNAMES);
  return male ? `${pick(MALE)} ${surname}` : `${pick(FEMALE)} ${surname.replace(/(ov|ev|yev)$/, "$1a")}`;
}

function addDays(date, days) {
  const d = new Date(`${date}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}
const weekday = (date) => new Date(`${date}T00:00:00Z`).getUTCDay() || 7;

// ---------------------------------------------------------------------------

const force = process.argv.includes("--force");
const db = initDb();
const others = db.prepare("SELECT COUNT(*) FROM users WHERE role != 'super_admin'").pluck().get();
if (others > 0 && !force) {
  console.error(`[demo] The database already has ${others} users. Nothing was changed.`);
  console.error("[demo] To delete ALL data (except the super_admin) and load the demo, run: npm run demo -- --force");
  process.exit(1);
}

const started = Date.now();
const now = today();
// SQLite UTC time `minutes` ago (rows that happened "earlier today", never in the future).
const minutesAgo = (minutes) => new Date(Date.now() - minutes * 60000).toISOString().slice(0, 19).replace("T", " ");
const month = currentMonth();
const firstMonth = shiftMonth(month, -(MONTHS - 1));
const hash = bcrypt.hashSync(DEMO_PASSWORD, 10);

const insertUser = db.prepare(
  `INSERT INTO users (full_name, phone, username, password_hash, role, birth_date, address, father_phone, mother_phone, created_at)
   VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
);
const insertGroup = db.prepare("INSERT INTO groups (name, teacher_id, monthly_fee, created_at) VALUES (?, ?, ?, ?)");
const insertSlot = db.prepare("INSERT INTO group_schedules (group_id, weekday, start_time, end_time) VALUES (?, ?, ?, ?)");
const insertMember = db.prepare("INSERT INTO group_students (group_id, student_id, joined_at) VALUES (?, ?, ?)");
const insertEvent = db.prepare("INSERT INTO enrollment_events (group_id, student_id, event, event_date) VALUES (?, ?, ?, ?)");
const insertPayment = db.prepare(
  `INSERT INTO payments (student_id, group_id, month, amount, status, paid_at, method, note)
   VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
);
const insertAttendance = db.prepare(
  "INSERT INTO attendance (group_id, student_id, lesson_date, status) VALUES (?, ?, ?, ?)",
);
const insertHomework = db.prepare(
  "INSERT INTO homeworks (group_id, title, description, due_date, created_at) VALUES (?, ?, ?, ?, ?)",
);
const insertLesson = db.prepare("INSERT INTO lessons (group_id, lesson_date, topic) VALUES (?, ?, ?)");
const insertGrade = db.prepare(
  "INSERT INTO grades (group_id, student_id, homework_id, score, comment, graded_at) VALUES (?, ?, ?, ?, ?, ?)",
);
const insertNotice = db.prepare(
  "INSERT OR IGNORE INTO notifications (user_id, kind, ref, data, created_at, read_at) VALUES (?, ?, ?, ?, ?, ?)",
);

const stats = {};

db.transaction(() => {
  if (force) {
    // Children first: payments block deleting users and groups.
    for (const table of ["event_signups", "events", "promo_interests", "promos", "audit_log", "reward_requests", "rewards", "point_bonuses", "refunds", "payment_claims", "leads", "announcements", "notifications", "payments", "grades", "homeworks", "lessons", "attendance", "enrollment_events",
      "group_students", "group_schedules", "groups"]) {
      db.prepare(`DELETE FROM ${table}`).run();
    }
    db.prepare("DELETE FROM sessions WHERE user_id IN (SELECT id FROM users WHERE role != 'super_admin')").run();
    db.prepare("DELETE FROM users WHERE role != 'super_admin'").run();
  }

  const createdAt = `${firstMonth}-01 09:00:00`;
  const user = (role, username, extra = {}) =>
    Number(insertUser.run(
      extra.name ?? person(), phone(), username, hash, role,
      extra.birth ?? null, extra.address ?? null, extra.father ?? null, extra.mother ?? null, createdAt,
    ).lastInsertRowid);

  for (let i = 1; i <= COUNTS.admins; i++) user("admin", `admin${i}`);
  const teachers = [];
  for (let i = 1; i <= COUNTS.teachers; i++) {
    teachers.push(user("teacher", `teacher${String(i).padStart(2, "0")}`, {
      birth: `19${between(75, 99)}-0${between(1, 9)}-1${between(0, 9)}`,
      address: `Toshkent, ${pick(STREETS)} ko'chasi, ${between(1, 120)}-uy`,
    }));
  }

  // Groups: each teacher leads two.
  const groups = [];
  for (let i = 0; i < COUNTS.groups; i++) {
    const [subject, fee, homeworks] = SUBJECTS[i % SUBJECTS.length];
    const name = `${subject} ${LEVELS[Math.floor(i / SUBJECTS.length)]}`;
    const [days, start, end] = SLOTS[(i * 5) % SLOTS.length];
    const id = Number(insertGroup.run(name, teachers[i % teachers.length], fee, createdAt).lastInsertRowid);
    for (const day of days) insertSlot.run(id, day, start, end);
    db.prepare("UPDATE groups SET room = ?, capacity = ?, start_date = ? WHERE id = ?")
      .run(String(101 + i), 25, createdAt.slice(0, 10), id); // one room per group: no clashes
    groups.push({ id, fee, days, homeworks, members: [] });
  }

  // Students: most attend one group, every fourth one attends two.
  // Address and the father's phone are required; every 150th student is an old
  // record without them, to show the "missing info" hint.
  const student = (i) => {
    const old = i % 150 === 0;
    return user("student", `student${String(i).padStart(4, "0")}`, {
      birth: `20${between(5, 14).toString().padStart(2, "0")}-${String(between(1, 12)).padStart(2, "0")}-${String(between(1, 28)).padStart(2, "0")}`,
      address: old ? null : `Toshkent, ${pick(STREETS)} ko'chasi, ${between(1, 120)}-uy`,
      father: old ? null : phone(),
      mother: old ? null : chance(0.9) ? phone() : null,
    });
  };
  // About half the students were already there when the history starts; the rest joined later.
  const joinDate = () => `${shiftMonth(month, chance(0.5) ? -(MONTHS - 1) : -between(0, MONTHS - 2))}-${String(between(1, 25)).padStart(2, "0")}`;

  for (let i = 1; i <= COUNTS.students; i++) {
    const id = student(i);
    const first = groups[between(0, groups.length - 1)];
    const chosen = [first];
    if (i % 4 === 0) {
      const second = pick(groups);
      if (second !== first) chosen.push(second);
    }
    for (const group of chosen) {
      let joined = joinDate();
      if (joined > now) joined = now;
      insertMember.run(group.id, id, joined);
      insertEvent.run(group.id, id, "joined", joined);
      group.members.push({ id, joined });
    }
  }

  // Former students (left or graduated): history only, no current group.
  for (let i = 1; i <= COUNTS.leftStudents; i++) {
    const id = student(COUNTS.students + i);
    const group = pick(groups);
    const joined = `${firstMonth}-${String(between(1, 20)).padStart(2, "0")}`;
    const leftOn = `${shiftMonth(month, -between(0, MONTHS - 2))}-${String(between(1, 25)).padStart(2, "0")}`;
    insertEvent.run(group.id, id, "joined", joined);
    insertEvent.run(group.id, id, chance(0.6) ? "left" : "graduated", leftOn > now ? now : leftOn);
    db.prepare("UPDATE users SET is_active = 0 WHERE id = ?").run(id);
    // They paid for the months they studied.
    for (let m = joined.slice(0, 7); m < leftOn.slice(0, 7); m = shiftMonth(m, 1)) {
      insertPayment.run(id, group.id, m, group.fee, "paid", `${m}-0${between(1, 9)}`, method(), null);
    }
  }

  // Payments: past months are nearly all paid, the current month is half done.
  // A missing record means debt (same as in the app).
  const lastPaid = new Map();
  for (const group of groups) {
    for (const { id, joined } of group.members) {
      const lazy = chance(0.08); // these students often owe money
      // Some students have a 10% discount in their group (e.g. siblings).
      const discount = chance(0.05) ? Math.round(group.fee * 0.1) : 0;
      if (discount) db.prepare("UPDATE group_students SET discount = ? WHERE group_id = ? AND student_id = ?").run(discount, group.id, id);
      const fee = group.fee - discount;
      for (let m = joined.slice(0, 7); m <= month; m = shiftMonth(m, 1)) {
        const paidChance = m === month ? 0.7 : lazy ? 0.5 : 0.96;
        if (!chance(paidChance)) continue;
        const day = m === month ? Math.min(between(1, 10), Number(now.slice(8, 10))) : between(1, 15);
        const paidAt = `${m}-${String(day).padStart(2, "0")}`; // the app stores the payment day only
        // A few pay only part of the fee (the rest is still owed).
        if (chance(0.04)) {
          insertPayment.run(id, group.id, m, Math.round(fee / 2), "partial", paidAt, method(), null);
          continue;
        }
        const amount = fee;
        const paymentId = insertPayment.run(id, group.id, m, amount, "paid", paidAt, method(), discount ? "Chegirma 10%" : null).lastInsertRowid;
        // Rarely money is given back (the student stopped in the middle of the month).
        if (m < month && chance(0.004)) {
          db.prepare("INSERT INTO refunds (payment_id, amount, reason, refunded_on, created_by) VALUES (?, ?, ?, ?, NULL)")
            .run(paymentId, Math.round(amount / 2), "Oy o'rtasida to'xtatdi", `${m}-20`);
        }
        lastPaid.set(id, { group: group.id, month: m, amount, paidAt });
      }
    }
  }

  // Attendance and homework for the last WEEKS weeks.
  const startDay = addDays(now, -WEEKS * 7);
  for (const group of groups) {
    let week = 0;
    for (let d = startDay; d <= now; d = addDays(d, 1)) {
      if (!group.days.includes(weekday(d))) continue;
      for (const { id, joined } of group.members) {
        if (joined > d) continue;
        const roll = rand();
        insertAttendance.run(group.id, id, d, roll < 0.84 ? "present" : roll < 0.92 ? "late" : "absent");
      }
      // The lesson's topic: the week's subject (most lessons have one).
      const topicWeek = weekday(d) === group.days[0] ? week : Math.max(week - 1, 0);
      if (chance(0.85)) insertLesson.run(group.id, d, group.homeworks[topicWeek % group.homeworks.length]);
      // First lesson of each week: new homework, graded by the next lesson.
      if (weekday(d) === group.days[0]) {
        const title = group.homeworks[week % group.homeworks.length];
        week++;
        const hw = Number(insertHomework.run(group.id, title, null, addDays(d, 2), `${d} 12:00:00`).lastInsertRowid);
        if (addDays(d, 2) > now) continue;
        for (const { id, joined } of group.members) {
          if (joined > d || !chance(0.8)) continue;
          const score = Math.max(20, Math.min(100, Math.round(72 + (rand() + rand() + rand() - 1.5) * 35)));
          insertGrade.run(group.id, id, hw, score, null, `${addDays(d, 2)} 18:00:00`);
        }
      }
    }
  }

  // Notifications: monthly reports for the super admin, "payment received" for students.
  const superAdmin = db.prepare("SELECT id FROM users WHERE role = 'super_admin' ORDER BY id LIMIT 1").pluck().get();
  if (superAdmin) {
    for (let k = 1; k < MONTHS; k++) {
      const m = shiftMonth(month, -k);
      insertNotice.run(superAdmin, "monthly_report", m, null, `${shiftMonth(m, 1)}-01 06:00:00`, k > 1 ? `${shiftMonth(m, 1)}-02 09:00:00` : null);
    }
  }
  const groupNames = new Map(db.prepare("SELECT id, name FROM groups").all().map((g) => [g.id, g.name]));
  for (const [studentId, p] of lastPaid) {
    const data = JSON.stringify({ month: p.month, group: groupNames.get(p.group), amount: p.amount, method: "cash" });
    const at = `${p.paidAt} ${String(between(9, 19)).padStart(2, "0")}:${String(between(10, 59))}:00`;
    insertNotice.run(studentId, "payment_received", `${p.group}:${p.month}`, data, at, chance(0.6) ? at : null);
  }

  // Leads: people who asked about courses in the last weeks, at every stage.
  const admin = db.prepare("SELECT id FROM users WHERE role = 'admin' ORDER BY id LIMIT 1").pluck().get();
  const COURSES = ["Ingliz tili", "IELTS", "Matematika", "Rus tili", "Dasturlash", "Arab tili"];
  const LEAD_SOURCES = ["instagram", "telegram", "friend", "banner", "walk_in", "call", "other"];
  const insertLead = db.prepare(
    `INSERT INTO leads (full_name, phone, course, source, status, trial_date, group_id, note, created_by, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
  );
  for (let i = 0; i < 36; i++) {
    const created = addDays(now, -between(0, 40));
    const status = pick(["new", "new", "new", "contacted", "contacted", "trial", "trial", "lost"]);
    const trial = status === "trial" ? addDays(now, between(-3, 7)) : null;
    insertLead.run(
      person(), phone(), pick(COURSES), pick(LEAD_SOURCES), status, trial,
      status === "trial" ? pick(groups).id : null, chance(0.3) ? "Kechqurun qulay" : null, admin,
      `${created} 10:00:00`, `${addDays(created, between(0, 3)) > now ? now : addDays(created, between(0, 3))} 12:00:00`,
    );
  }

  // A few online payments sent by students, waiting for staff to check them.
  const unpaidNow = db
    .prepare(
      `SELECT gs.student_id, gs.group_id, g.monthly_fee, g.name AS group_name, u.full_name FROM group_students gs
       JOIN groups g ON g.id = gs.group_id JOIN users u ON u.id = gs.student_id
       LEFT JOIN payments p ON p.student_id = gs.student_id AND p.group_id = gs.group_id AND p.month = ?
       WHERE p.id IS NULL AND u.is_active = 1 ORDER BY gs.student_id LIMIT 5`,
    )
    .all(month);
  const staffIds = db.prepare("SELECT id FROM users WHERE role IN ('admin', 'super_admin') AND is_active = 1").pluck().all();
  for (const [i, c] of unpaidNow.entries()) {
    const amount = i === 2 ? Math.round(c.monthly_fee / 2) : c.monthly_fee;
    const method = ["click", "payme", "card", "transfer", "click"][i];
    const at = minutesAgo((5 - i) * 40);
    const id = db
      .prepare("INSERT INTO payment_claims (student_id, group_id, month, amount, method, note, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)")
      .run(c.student_id, c.group_id, month, amount, method, i === 1 ? "Otam to'ladi" : null, at).lastInsertRowid;
    const data = JSON.stringify({ student: c.full_name, group: c.group_name, month, amount, method });
    for (const staff of staffIds) insertNotice.run(staff, "payment_claim", String(id), data, at, null);
  }

  // Points shop: a few rewards, some extra points from teachers, 3 requests to hand over.
  const rewardIds = [
    ["Daftar va ruchka", "Markaz logotipli daftar", 150, 40],
    ["Futbolka", "Markaz futbolkasi", 600, 15],
    ["Kinoga chipta", null, 400, null],
    ["Bir oylik to'lovga 10% chegirma", "Keyingi oy uchun", 1200, null],
    ["Simsiz quloqchin", null, 2500, 3],
  ].map(([name, description, cost, stock]) =>
    db.prepare("INSERT INTO rewards (name, description, cost, stock) VALUES (?, ?, ?, ?)").run(name, description, cost, stock).lastInsertRowid);
  const insertBonus = db.prepare(
    "INSERT INTO point_bonuses (student_id, group_id, points, reason, created_by, created_at) VALUES (?, ?, ?, ?, ?, ?)",
  );
  const BONUS_REASONS = [[10, "Darsda faol"], [15, "Olimpiadada qatnashdi"], [5, "Uy vazifasini a'lo bajardi"], [-5, "Darsga telefon bilan chalg'idi"]];
  for (const group of groups) {
    const teacherId = db.prepare("SELECT teacher_id FROM groups WHERE id = ?").pluck().get(group.id);
    for (const { id } of group.members) {
      if (!chance(0.25)) continue;
      const [pts, reason] = pick(BONUS_REASONS);
      insertBonus.run(id, group.id, pts, reason, teacherId, `${addDays(now, -between(0, 25))} 15:00:00`);
    }
  }
  const askers = db.prepare("SELECT student_id FROM group_students ORDER BY student_id LIMIT 3 OFFSET 20").pluck().all();
  for (const [i, studentId] of askers.entries()) {
    const at = minutesAgo((3 - i) * 35);
    const id = db
      .prepare("INSERT INTO reward_requests (reward_id, student_id, cost, created_at) VALUES (?, ?, 150, ?)")
      .run(rewardIds[0], studentId, at).lastInsertRowid;
    db.prepare("UPDATE rewards SET stock = stock - 1 WHERE id = ?").run(rewardIds[0]);
    const name = db.prepare("SELECT full_name FROM users WHERE id = ?").pluck().get(studentId);
    for (const staff of staffIds) insertNotice.run(staff, "reward_request", String(id), JSON.stringify({ student: name, text: "Daftar va ruchka" }), at, null);
  }

  // Activity log of the last days: what staff and teachers did.
  const insertAudit = db.prepare(
    `INSERT INTO audit_log (actor_id, actor_name, actor_role, action, target_type, target_id, target_name, details, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
  );
  const staffRows = db.prepare("SELECT id, full_name, role FROM users WHERE role IN ('admin', 'super_admin') AND is_active = 1").all();
  for (let k = 0; k < 80; k++) {
    const day = addDays(now, -Math.floor(k / 12));
    const time = `${day} ${String(3 + (k % 10)).padStart(2, "0")}:${String((k * 7) % 60).padStart(2, "0")}:00`;
    const group = pick(groups);
    const member = pick(group.members);
    const student = member && db.prepare("SELECT id, full_name FROM users WHERE id = ?").get(member.id);
    if (k % 3 === 0) {
      const t = db.prepare("SELECT u.id, u.full_name, g.name FROM groups g JOIN users u ON u.id = g.teacher_id WHERE g.id = ?").get(group.id);
      if (t) insertAudit.run(t.id, t.full_name, "teacher", "attendance_save", "group", group.id, t.name, JSON.stringify({ date: day, absent: between(0, 3) }), time);
    } else if (student) {
      const s = pick(staffRows);
      const fee = db.prepare("SELECT monthly_fee FROM groups WHERE id = ?").pluck().get(group.id);
      const groupName = db.prepare("SELECT name FROM groups WHERE id = ?").pluck().get(group.id);
      insertAudit.run(s.id, s.full_name, s.role, "payment_save", "user", student.id, student.full_name,
        JSON.stringify({ group: groupName, month, status: "paid", amount: fee }), time);
    }
  }

  // One announcement for everybody.
  const everyone = db.prepare("SELECT id FROM users WHERE role = 'student' AND is_active = 1").pluck().all();
  const text = "Hurmatli o'quvchilar! Shanba kuni markazda ochiq dars bo'ladi, ota-onalaringizni ham taklif qilamiz.";
  const annId = db
    .prepare("INSERT INTO announcements (author_id, text, recipients, created_at) VALUES (?, ?, ?, ?)")
    .run(admin, text, everyone.length, `${addDays(now, -2)} 08:00:00`).lastInsertRowid;
  for (const id of everyone) {
    insertNotice.run(id, "announcement", String(annId), JSON.stringify({ text, group: null }), `${addDays(now, -2)} 08:00:00`, chance(0.5) ? `${addDays(now, -1)} 09:00:00` : null);
  }

  // Home banners and events / free lessons.
  const newGroup = db
    .prepare("SELECT id FROM groups WHERE name LIKE 'IELTS%' ORDER BY id DESC LIMIT 1")
    .pluck().get();
  db.prepare("UPDATE groups SET start_date = ? WHERE id = ?").run(addDays(now, 10), newGroup);
  const insertPromo = db.prepare(
    `INSERT INTO promos (kind, title, subtitle, theme, art, group_id, link_url, link_label, sort, created_by)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
  );
  insertPromo.run("new_group", "Yangi IELTS guruhi ochildi!", "4 oyda 7.0 ga tayyorlanamiz. Joylar soni cheklangan.", "indigo", "rocket", newGroup, null, null, 1, admin);
  insertPromo.run("offer", "Do'stingizni olib keling", "U yozilsa, ikkalangizga ham 200 ball sovg'a!", "amber", "gift", null, "/student/rewards", "Sovg'alar", 2, admin);
  insertPromo.run("ad", "LC — bilim sari birinchi qadam", "10 dan ortiq yo'nalish, tajribali ustozlar, qulay jadval.", "teal", "spark", null, null, null, 3, admin);
  insertPromo.run("offer", "Yozgi intensiv kurslar", "Iyun–avgust: kuniga 3 soat, 2 oyda bir daraja yuqoriga.", "violet", "trophy", null, null, null, 4, admin);

  const insertCenterEvent = db.prepare(
    "INSERT INTO events (kind, title, description, starts_at, place, capacity, is_public, created_by) VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
  );
  const eventIds = [
    insertCenterEvent.run("free_lesson", "Ingliz tili: bepul ochiq dars", "Darajangizni bilib oling va ustoz bilan tanishing. Do'stlaringizni ham olib keling!", `${addDays(now, 2)} 16:00`, "3-xona", 20, 1, admin).lastInsertRowid,
    insertCenterEvent.run("event", "Matematika olimpiadasi", "Markaz o'quvchilari uchun. G'oliblarga 500 ball va sertifikat.", `${addDays(now, 5)} 10:00`, "Katta zal", 60, 0, admin).lastInsertRowid,
    insertCenterEvent.run("free_lesson", "Python: dasturlashga birinchi qadam", "Noutbuk shart emas, kompyuterlar markazda bor.", `${addDays(now, 7)} 15:00`, "Kompyuter xonasi", 12, 1, admin).lastInsertRowid,
    insertCenterEvent.run("event", "Ochiq eshiklar kuni", "Ota-onalar uchun: markaz bilan tanishuv, ustozlar bilan suhbat, choy.", `${addDays(now, 12)} 11:00`, "Markaz foyesi", null, 1, admin).lastInsertRowid,
  ];
  const goers = db.prepare("SELECT id, full_name, phone FROM users WHERE role = 'student' AND is_active = 1 ORDER BY id LIMIT 30 OFFSET 40").all();
  const insertSignup = db.prepare("INSERT INTO event_signups (event_id, user_id, full_name, phone, created_at) VALUES (?, ?, ?, ?, ?)");
  goers.forEach((g, i) => insertSignup.run(eventIds[i % 3], g.id, g.full_name, g.phone, `${addDays(now, -1)} 1${i % 10}:00:00`));

  // Parents: every father gets a parent account (as the app does when a student
  // is saved). student0001 and student0002 are siblings, so "parent1" sees both.
  const [first, second] = db.prepare("SELECT id, father_phone FROM users WHERE username IN ('student0001', 'student0002') ORDER BY username").all();
  db.prepare("UPDATE users SET father_phone = ? WHERE id = ?").run(first.father_phone, second.id);
  const parent1 = user("parent", "parent1", { name: "Karimov Bahodir (ota-ona)" });
  db.prepare("UPDATE users SET phone = ? WHERE id = ?").run(first.father_phone, parent1);
  const taken = new Set([phoneKey(first.father_phone)]);
  for (const s of db.prepare("SELECT full_name, father_phone FROM users WHERE role = 'student' AND father_phone IS NOT NULL ORDER BY id").all()) {
    const key = phoneKey(s.father_phone);
    if (!key || taken.has(key)) continue;
    taken.add(key);
    const id = user("parent", `p${key}`, { name: `${s.full_name.split(" ")[0]} (ota-ona)` });
    db.prepare("UPDATE users SET phone = ? WHERE id = ?").run(s.father_phone, id);
  }
  // parent1's copies of the children's notices (the app makes them in notify()).
  db.prepare(
    `INSERT OR IGNORE INTO notifications (user_id, kind, ref, data, created_at, read_at)
     SELECT ?, n.kind, CASE WHEN n.kind = 'announcement' THEN n.ref ELSE n.ref || '@' || n.user_id END,
            CASE WHEN n.kind = 'announcement' THEN n.data ELSE json_set(COALESCE(n.data, '{}'), '$.child', u.full_name) END,
            n.created_at, n.read_at
     FROM notifications n JOIN users u ON u.id = n.user_id WHERE n.user_id IN (?, ?)`,
  ).run(parent1, first.id, second.id);

  for (const table of ["users", "groups", "group_students", "payments", "attendance", "homeworks", "grades", "notifications", "leads", "promos", "events"]) {
    stats[table] = db.prepare(`SELECT COUNT(*) FROM ${table}`).pluck().get();
  }
})();

db.pragma("optimize");
console.log(`[demo] Done in ${((Date.now() - started) / 1000).toFixed(1)}s.`, stats);
console.log(`[demo] Log in as admin1, teacher01, student0001 or parent1 (two children) with password "${DEMO_PASSWORD}".`);
db.close();
