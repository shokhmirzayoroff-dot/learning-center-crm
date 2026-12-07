const ru = {
  appName: "CRM учебного центра",
  roles: {
    super_admin: "Супер-админ",
    admin: "Админ",
    teacher: "Преподаватель",
    student: "Ученик",
  },
  login: {
    title: "Вход",
    subtitle: "Войдите с логином и паролем, которые выдал администратор.",
    username: "Логин",
    password: "Пароль",
    submit: "Войти",
    submitting: "Вход...",
    errors: {
      required: "Введите логин и пароль.",
      invalid: "Неверный логин или пароль.",
      tooMany: "Слишком много попыток. Попробуйте снова через 15 минут.",
      disabled: "Этот аккаунт отключён. Обратитесь к администратору.",
    },
  },
  nav: {
    logout: "Выйти",
    language: "Язык",
  },
  dashboard: {
    welcome: "Добро пожаловать, {name}",
    admins: "Админы",
    teachers: "Преподаватели",
    students: "Ученики",
    groups: "Группы",
    debts: "Должники ({month})",
    myGroups: "Мои группы",
    studentsCount: "Учеников: {count}",
    noTeacherGroups: "Вам пока не назначены группы.",
    noStudentGroups: "Вы пока не состоите ни в одной группе.",
    payment: {
      paid: "оплачено",
      debt: "долг",
      none: "нет записи",
    },
    soonSuperAdmin: "Управление админами появится на следующем этапе.",
    soonAdmin: "Ученики, группы и оплаты появятся на следующих этапах.",
    soonStudent: "Расписание, посещаемость, домашние задания и оценки появятся на следующих этапах.",
  },
};

export default ru;
