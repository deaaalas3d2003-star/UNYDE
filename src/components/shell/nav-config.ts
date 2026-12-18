export type NavItem = { href: string; key: string; icon: string; exact?: boolean };

export const studentNav: NavItem[] = [
  { href: "/home", key: "home", icon: "home", exact: true },
  { href: "/plan", key: "plan", icon: "plan" },
  { href: "/search", key: "search", icon: "search" },
  { href: "/my-uploads", key: "myUploads", icon: "upload" },
  { href: "/profile", key: "profile", icon: "user" },
];
export const studentBottomNav = ["/home", "/plan", "/search", "/profile"];

export const professorNav: NavItem[] = [
  { href: "/professor", key: "professorHome", icon: "home", exact: true },
  { href: "/professor/claims", key: "claims", icon: "claims" },
  { href: "/search", key: "search", icon: "search" },
];

export const adminNav: NavItem[] = [
  { href: "/admin", key: "adminHome", icon: "home", exact: true },
  { href: "/admin/moderation", key: "moderation", icon: "moderation" },
  { href: "/admin/professors", key: "professors", icon: "badge" },
  { href: "/admin/claims", key: "claims", icon: "claims" },
  { href: "/admin/transcripts", key: "transcripts", icon: "transcript" },
  { href: "/admin/reports", key: "reports", icon: "flag" },
  { href: "/admin/copyright", key: "copyright", icon: "copyright" },
  { href: "/admin/users", key: "users", icon: "users" },
  { href: "/admin/academic", key: "academic", icon: "academic" },
  { href: "/admin/ai", key: "aiSettings", icon: "ai" },
  { href: "/admin/audit", key: "audit", icon: "audit" },
  { href: "/admin/outbox", key: "outbox", icon: "mail" },
];
