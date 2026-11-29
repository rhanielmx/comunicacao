import {
  CalendarDays,
  CalendarRange,
  ClipboardList,
  FolderOpen,
  LayoutDashboard,
  Palette,
  Users,
} from "lucide-react";

export const navItems = [
  { href: "/dashboard", label: "Painel", icon: LayoutDashboard },
  { href: "/solicitacoes", label: "Solicitações", icon: ClipboardList },
  { href: "/cronograma", label: "Cronograma", icon: CalendarRange },
  { href: "/eventos", label: "Eventos", icon: CalendarDays },
  { href: "/equipe", label: "Equipe", icon: Users },
  { href: "/biblioteca", label: "Biblioteca", icon: FolderOpen },
  { href: "/templates", label: "Templates", icon: Palette },
] as const;
