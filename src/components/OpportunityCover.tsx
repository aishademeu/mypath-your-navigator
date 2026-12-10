import {
  BookOpen,
  BriefcaseBusiness,
  Code2,
  FlaskConical,
  GraduationCap,
  HeartHandshake,
  Lightbulb,
  Rocket,
  Trophy,
  UsersRound,
  type LucideIcon,
} from "lucide-react";
import type { Category } from "@/lib/opportunities";

const VISUALS: Record<Category, { Icon: LucideIcon; surface: string; glow: string }> = {
  Scholarships: { Icon: GraduationCap, surface: "from-[#243b68] via-[#465d86] to-[#8d9ab2]", glow: "bg-[#e8d8b8]" },
  Internships: { Icon: BriefcaseBusiness, surface: "from-[#244e50] via-[#3d7770] to-[#b6c9b5]", glow: "bg-[#e8dfc8]" },
  Research: { Icon: FlaskConical, surface: "from-[#3d356b] via-[#6d6797] to-[#c0b9d8]", glow: "bg-[#f0e4c9]" },
  Competitions: { Icon: Trophy, surface: "from-[#714a37] via-[#a36b4b] to-[#e0b98a]", glow: "bg-[#f5e4bf]" },
  Volunteering: { Icon: HeartHandshake, surface: "from-[#315b4b] via-[#65927a] to-[#c1d3b7]", glow: "bg-[#f2e8cc]" },
  "Leadership Programs": { Icon: UsersRound, surface: "from-[#593c55] via-[#8c6278] to-[#d8b6bd]", glow: "bg-[#f4e6c9]" },
  Projects: { Icon: Lightbulb, surface: "from-[#66522e] via-[#a88a50] to-[#dfc99b]", glow: "bg-[#f6e9c8]" },
  "Summer Programs": { Icon: Rocket, surface: "from-[#2c536d] via-[#5e91a0] to-[#c5d8d0]", glow: "bg-[#f3e5c8]" },
};

export function OpportunityCover({
  category,
  label,
  compact = false,
}: {
  category: Category;
  label: string;
  compact?: boolean;
}) {
  const visual = VISUALS[category] ?? VISUALS.Projects;
  const Icon = visual.Icon;

  return (
    <div
      aria-hidden="true"
      className={`relative isolate overflow-hidden bg-gradient-to-br ${visual.surface} ${compact ? "h-24" : "h-32"}`}
    >
      <div className={`absolute -right-7 -top-10 rounded-full opacity-80 blur-[1px] ${visual.glow} ${compact ? "h-28 w-28" : "h-40 w-40"}`} />
      <div className="absolute -bottom-12 left-[28%] h-36 w-36 rounded-full border border-white/25" />
      <div className="absolute -bottom-16 left-[36%] h-36 w-36 rounded-full border border-white/15" />
      <div className="absolute inset-0 opacity-[0.12]" style={{ backgroundImage: "radial-gradient(rgba(255,255,255,.9) 1px, transparent 1px)", backgroundSize: "15px 15px" }} />
      <div className="absolute inset-y-0 left-0 flex items-center pl-5">
        <div className={`flex items-center justify-center rounded-2xl border border-white/35 bg-white/15 text-white shadow-lg backdrop-blur-sm ${compact ? "h-12 w-12" : "h-16 w-16"}`}>
          <Icon className={compact ? "h-6 w-6" : "h-8 w-8"} strokeWidth={1.5} />
        </div>
      </div>
      <div className="absolute bottom-4 right-4 max-w-[65%] text-right text-[10px] font-semibold uppercase tracking-[0.18em] text-white/85">
        {label}
      </div>
    </div>
  );
}
