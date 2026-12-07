const en = {
  appName: "Learning Center CRM",
  roles: {
    super_admin: "Super admin",
    admin: "Admin",
    teacher: "Teacher",
    student: "Student",
  },
  login: {
    title: "Sign in",
    subtitle: "Sign in with the account given by your administrator.",
    username: "Username",
    password: "Password",
    submit: "Sign in",
    submitting: "Signing in...",
    errors: {
      required: "Enter your username and password.",
      invalid: "Invalid username or password.",
      tooMany: "Too many failed attempts. Try again in 15 minutes.",
      disabled: "This account is disabled. Contact the administrator.",
    },
  },
  nav: {
    logout: "Log out",
    language: "Language",
  },
  dashboard: {
    welcome: "Welcome, {name}",
    admins: "Admins",
    teachers: "Teachers",
    students: "Students",
    groups: "Groups",
    debts: "Debts ({month})",
    myGroups: "My groups",
    studentsCount: "{count} students",
    noTeacherGroups: "No groups assigned yet.",
    noStudentGroups: "You are not in any group yet.",
    payment: {
      paid: "paid",
      debt: "debt",
      none: "no record",
    },
    soonSuperAdmin: "Managing admins is coming in the next phase.",
    soonAdmin: "Students, groups and payments are coming in the next phases.",
    soonStudent: "Schedule, attendance, homework and grades are coming in later phases.",
  },
};

export default en;
