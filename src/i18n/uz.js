const uz = {
  appName: "O'quv markazi CRM",
  roles: {
    super_admin: "Super admin",
    admin: "Admin",
    teacher: "O'qituvchi",
    student: "O'quvchi",
  },
  login: {
    title: "Kirish",
    subtitle: "Administrator bergan login va parol bilan kiring.",
    username: "Login",
    password: "Parol",
    submit: "Kirish",
    submitting: "Kirilmoqda...",
    errors: {
      required: "Login va parolni kiriting.",
      invalid: "Login yoki parol noto'g'ri.",
      tooMany: "Juda ko'p urinish bo'ldi. 15 daqiqadan keyin qayta urinib ko'ring.",
      disabled: "Bu hisob o'chirilgan. Administratorga murojaat qiling.",
    },
  },
  nav: {
    logout: "Chiqish",
    language: "Til",
  },
  dashboard: {
    welcome: "Xush kelibsiz, {name}",
    admins: "Adminlar",
    teachers: "O'qituvchilar",
    students: "O'quvchilar",
    groups: "Guruhlar",
    debts: "Qarzdorlar ({month})",
    myGroups: "Mening guruhlarim",
    studentsCount: "{count} ta o'quvchi",
    noTeacherGroups: "Hozircha sizga guruh biriktirilmagan.",
    noStudentGroups: "Siz hali hech qaysi guruhda emassiz.",
    payment: {
      paid: "to'langan",
      debt: "qarz",
      none: "ma'lumot yo'q",
    },
    soonSuperAdmin: "Adminlarni boshqarish keyingi bosqichda qo'shiladi.",
    soonAdmin: "O'quvchilar, guruhlar va to'lovlar keyingi bosqichlarda qo'shiladi.",
    soonStudent: "Dars jadvali, davomat, uy vazifalari va baholar keyingi bosqichlarda qo'shiladi.",
  },
};

export default uz;
