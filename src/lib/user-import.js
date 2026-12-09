import "server-only";
import crypto from "node:crypto";
import bcrypt from "bcryptjs";
import { getDb } from "@/lib/db";
import { canManageRole } from "@/lib/permissions";
import { addStudent } from "@/lib/groups";
import { saveProfileDetails } from "@/lib/users";
import { readUserForm } from "@/lib/validation";
import { excelDate, readTable } from "@/lib/xlsx-read";

// Bulk import of users from Excel (.xlsx) or .csv. The first row holds the column names.
export const IMPORT_COLUMNS = ["full_name", "username", "password", "role", "phone", "group", "birth_date", "father_phone", "mother_phone", "address"];
export const MAX_IMPORT_ROWS = 500;
export const MAX_IMPORT_BYTES = 2 * 1024 * 1024;

// Column names people may write instead (uz / ru / en), compared in lower case.
const ALIASES = {
  full_name: ["full_name", "f.i.sh", "fish", "fio", "ism familiya", "ism", "name", "full name", "фио", "имя"],
  username: ["username", "login", "логин"],
  password: ["password", "parol", "пароль"],
  role: ["role", "rol", "роль"],
  phone: ["phone", "telefon", "телефон"],
  group: ["group", "guruh", "группа"],
  birth_date: ["birth_date", "tug'ilgan sana", "tugilgan sana", "дата рождения", "birthday"],
  father_phone: ["father_phone", "otasining telefoni", "ota telefoni", "телефон отца"],
  mother_phone: ["mother_phone", "onasining telefoni", "ona telefoni", "телефон матери"],
  address: ["address", "manzil", "адрес"],
};
const ROLE_WORDS = {
  student: ["student", "o'quvchi", "oquvchi", "ученик", ""],
  teacher: ["teacher", "o'qituvchi", "oqituvchi", "учитель"],
  admin: ["admin", "administrator", "админ"],
};

const norm = (s) => String(s ?? "").trim().toLowerCase().replace(/[ʻʼ`’‘]/g, "'");

function columnMap(header) {
  const map = {};
  header.forEach((name, i) => {
    const key = Object.keys(ALIASES).find((k) => ALIASES[k].includes(norm(name)));
    if (key && map[key] == null) map[key] = i;
  });
  return map;
}

const newPassword = () => crypto.randomBytes(6).toString("base64url").replace(/[-_]/g, "x").slice(0, 8);

// Checks every row; nothing is saved if any row is wrong.
// Returns { errors: [{ row, key, params }] } or { rows: [values...] } ready to save.
export function checkImport(buf, fileName, actorRole) {
  let table;
  try {
    table = readTable(buf, fileName).filter((r) => r.some((c) => c !== ""));
  } catch {
    return { errors: [{ row: 0, key: "import.errors.file" }] };
  }
  if (table.length < 2) return { errors: [{ row: 0, key: "import.errors.empty" }] };
  if (table.length - 1 > MAX_IMPORT_ROWS) return { errors: [{ row: 0, key: "import.errors.tooMany", params: { max: MAX_IMPORT_ROWS } }] };
  const cols = columnMap(table[0]);
  if (cols.full_name == null || cols.username == null) return { errors: [{ row: 0, key: "import.errors.columns" }] };

  const db = getDb();
  const taken = new Set(db.prepare("SELECT lower(username) FROM users").pluck().all());
  const groups = db.prepare("SELECT g.id, g.name, g.capacity, (SELECT COUNT(*) FROM group_students WHERE group_id = g.id) AS n FROM groups g").all();
  const groupByName = new Map(groups.map((g) => [norm(g.name), g]));
  const seen = new Set();
  const errors = [];
  const rows = [];

  table.slice(1).forEach((cells, i) => {
    const rowNo = i + 2; // as in Excel: row 1 is the header
    const get = (key) => (cols[key] == null ? "" : String(cells[cols[key]] ?? "").trim());
    const roleWord = norm(get("role"));
    const role = Object.keys(ROLE_WORDS).find((r) => ROLE_WORDS[r].includes(roleWord));
    if (!role || !canManageRole(actorRole, role)) return errors.push({ row: rowNo, key: "import.errors.role", params: { value: get("role") } });

    const generated = get("password") ? null : newPassword();
    const form = new FormData();
    for (const key of ["full_name", "username", "phone", "father_phone", "mother_phone", "address"]) form.set(key, get(key));
    form.set("birth_date", get("birth_date") ? excelDate(get("birth_date")) : "");
    form.set("password", generated ?? get("password"));
    form.set("role", role);
    const { values, errorKey } = readUserForm(form, { passwordRequired: true });
    if (errorKey) return errors.push({ row: rowNo, key: errorKey });

    const uname = values.username.toLowerCase();
    if (taken.has(uname) || seen.has(uname)) return errors.push({ row: rowNo, key: "users.errors.usernameTaken", params: { value: values.username } });
    seen.add(uname);

    let group = null;
    if (get("group")) {
      group = groupByName.get(norm(get("group")));
      if (!group || role !== "student") return errors.push({ row: rowNo, key: "import.errors.group", params: { value: get("group") } });
      if (group.capacity && group.n >= group.capacity) return errors.push({ row: rowNo, key: "groups.errors.full", params: { capacity: group.capacity } });
      group.n++;
    }
    rows.push({ ...values, generated, group });
  });
  return errors.length ? { errors: errors.slice(0, 50), total: errors.length } : { rows };
}

// Saves checked rows in one transaction. Returns [{ full_name, username, role, password (if made here), group }].
export function saveImport(rows) {
  const db = getDb();
  const insert = db.prepare("INSERT INTO users (full_name, username, password_hash, role) VALUES (?, ?, ?, ?)");
  return db.transaction(() =>
    rows.map((v) => {
      const id = insert.run(v.full_name, v.username, bcrypt.hashSync(v.password, 10), v.role).lastInsertRowid;
      saveProfileDetails(id, v);
      if (v.group) addStudent(v.group.id, id);
      return { id, full_name: v.full_name, username: v.username, role: v.role, password: v.generated, group: v.group?.name ?? null };
    }),
  )();
}
