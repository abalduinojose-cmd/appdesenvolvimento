import {
  CalendarCheck,
  History,
  LayoutDashboard,
  Target,
  Wallet,
  type LucideIcon,
} from "lucide-react";

export type ItemDeNavegacao = {
  href: string;
  rotulo: string;
  icone: LucideIcon;
};

export const NAVEGACAO: ItemDeNavegacao[] = [
  { href: "/", rotulo: "Painel", icone: LayoutDashboard },
  { href: "/today", rotulo: "Hoje", icone: CalendarCheck },
  { href: "/goals", rotulo: "Metas", icone: Target },
  { href: "/finance", rotulo: "Finanças", icone: Wallet },
  { href: "/history", rotulo: "Histórico", icone: History },
];

export function ehRotaAtiva(pathname: string, href: string): boolean {
  if (href === "/") return pathname === "/";
  return pathname === href || pathname.startsWith(`${href}/`);
}
