import {
  BookOpen,
  CircuitBoard,
  Code2,
  Cog,
  Cpu,
  Folder,
  Layers,
  Wallet,
  Wrench,
  type LucideIcon,
} from "lucide-react";

const icons: Record<string, LucideIcon> = {
  cpu: Cpu,
  "circuit-board": CircuitBoard,
  code: Code2,
  cog: Cog,
  wallet: Wallet,
  wrench: Wrench,
  folder: Folder,
  layers: Layers,
};

export function categoryIcon(name: string): LucideIcon {
  return icons[name] ?? BookOpen;
}
