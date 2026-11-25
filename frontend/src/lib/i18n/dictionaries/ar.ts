import type { Dictionary } from "../types";

export const ar: Dictionary = {
  common: {
    brandName: "Scout",
    brandSuffix: "IQ",
    brandTagline: "الاستخبارات الكروية",
    demoBadge: "مساحة تجريبية",
    shellPreviewBadge: "الهيكل الأساسي",
    searchPlaceholder: "ابحث عن اللاعبين، القوائم المختصرة، الكشافين...",
    shortcutSearch: "⌘K",
    collapseSidebar: "طي القائمة الجانبية",
    expandSidebar: "توسيع القائمة الجانبية",
    openMenu: "فتح قائمة التنقل",
    closeMenu: "إغلاق قائمة التنقل",
    newReport: "تقرير جديد",
    notifications: "الإشعارات",
    language: "اللغة",
    awaitingData: "بانتظار الربط بقاعدة البيانات الخلفية",
    noDataConnected: "لا توجد بيانات متصلة حالياً",
    workspace: "نادي الاستقطاب التجريبي",
    roleLabel: "المدير الرياضي",
    switchWorkspace: "تبديل مساحة النادي",
    verifiedTokens: "رموز التصميم من Stitch مفعّلة",
    rtlSupported: "دعم EN / FR / AR (RTL) جاهز",
  },
  navigation: {
    sections: {
      overview: "نظرة عامة",
      intelligence: "الذكاء التحليلي",
      scouting: "الاستكشاف",
      recruitment: "الاستقطاب",
      workspace: "مساحة العمل",
    },
    items: {
      dashboard: "لوحة التحكم",
      players: "قاعدة بيانات اللاعبين",
      compare: "مقارنة اللاعبين",
      reports: "تقارير الاستكشاف",
      shortlists: "القوائم المختصرة",
      pipeline: "مسار التعاقدات",
      assistant: "المساعد الذكي",
    },
    breadcrumbs: {
      root: "الاستقطاب",
      module: "الذكاء التحليلي",
      current: "لوحة التحكم",
    },
  },
  topbar: {
    activeSeason: "نافذة الانتقالات 2025/26",
    profileMenu: {
      account: "ملف الحساب",
      workspaceSettings: "إعدادات مساحة العمل",
      signOut: "تسجيل الخروج",
    },
  },
  dashboard: {
    title: "استخبارات الاستقطاب الكروي",
    subtitle:
      "واجهة التحقق من الهيكل الأساسي ونظام التصميم. سيتم ربط خدمات FastAPI في المراحل القادمة.",
    statusLabel: "فحص الهيكل",
    actions: {
      discoverPlayers: "قاعدة اللاعبين",
      createShortlist: "القوائم المختصرة",
      comparePlayers: "مقارنة",
    },
    kpis: {
      indexedPlayers: {
        label: "اللاعبون المفهرسون",
        hint: "السجل العالمي للاعبين (المرحلة 3)",
      },
      activeShortlists: {
        label: "قوائم النادي المختصرة",
        hint: "أهداف معزولة لكل نادٍ (المرحلة 6)",
      },
      scoutingReports: {
        label: "تقارير الاستكشاف",
        hint: "تقييمات فنية منظمة (المرحلة 6)",
      },
      pipelineTargets: {
        label: "أهداف مسار التعاقد",
        hint: "مراحل الاستقطاب النشطة (المرحلة 7)",
      },
    },
    panels: {
      designVerification: {
        title: "التحقق من نظام التصميم والألوان",
        description:
          "تدرج الداكن الكحلي، ولمسات الأخضر الزمردي، وخطوط Geist و Inter للأرقام الجدولية.",
        canvasToken: "الخلفية الأساسية (#101827)",
        surfaceToken: "سطح البطاقات (#1E293B)",
        primaryToken: "الأخضر الزمردي (#10B981)",
        typographyToken: "Geist / Inter (tnum)",
      },
      routeMap: {
        title: "بنية التنقل الأساسية (MVP)",
        description:
          "المسارات الأساسية مدمجة داخل AppShell، وسيتم بناء كل صفحة في مرحلتها المخصصة.",
        readyLabel: "الهيكل نشط",
        plannedLabel: "مسار جاهز",
      },
    },
  },
};
