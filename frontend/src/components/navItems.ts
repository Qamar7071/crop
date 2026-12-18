/* Navigation entries shared by the desktop sidebar, the phone bottom bar and its "More" sheet. */
import {
  BarChart3,
  BookOpen,
  Bot,
  CalendarDays,
  CloudSun,
  FlaskConical,
  History,
  Home,
  Info,
  Lightbulb,
  ScanLine,
  Sprout,
  Store,
  Tractor,
  UserCheck,
  Video,
  Wheat,
  type LucideIcon,
} from "lucide-react";

export interface NavEntry {
  to: string;
  key: string;
  icon: LucideIcon;
  end?: boolean;
}

export interface NavGroup {
  key: string;
  items: NavEntry[];
}

/** Desktop sidebar: every page, grouped by what the farmer is trying to do. */
export const NAV_GROUPS: NavGroup[] = [
  {
    key: "nav.group.diagnose",
    items: [
      { to: "/", key: "nav.home", icon: Home, end: true },
      { to: "/live", key: "nav.live", icon: Video },
      { to: "/scanner", key: "nav.scanner", icon: ScanLine },
      { to: "/assistant", key: "nav.assistant", icon: Bot },
    ],
  },
  {
    key: "nav.group.farm",
    items: [
      { to: "/farm", key: "nav.farm", icon: Tractor },
      { to: "/history", key: "nav.history", icon: History },
      { to: "/weather", key: "nav.weather", icon: CloudSun },
      { to: "/calendar", key: "nav.calendar", icon: CalendarDays },
    ],
  },
  {
    key: "nav.group.learn",
    items: [
      { to: "/guide", key: "nav.guide", icon: Sprout },
      { to: "/crops", key: "nav.crops", icon: Wheat },
      { to: "/library", key: "nav.library", icon: BookOpen },
      { to: "/tips", key: "nav.tips", icon: Lightbulb },
    ],
  },
  {
    key: "nav.group.community",
    items: [
      { to: "/market", key: "nav.market", icon: Store },
      { to: "/experts", key: "nav.experts", icon: UserCheck },
    ],
  },
  {
    key: "nav.group.insights",
    items: [
      { to: "/dashboard", key: "nav.dashboard", icon: BarChart3 },
      { to: "/field-intelligence", key: "nav.field", icon: FlaskConical },
      { to: "/about", key: "nav.about", icon: Info },
    ],
  },
];

/** Everything that is not in the bottom bar (Home, My Farm, Scan, Assistant). */
export const MORE_ITEMS: NavEntry[] = [
  { to: "/weather", key: "nav.weather", icon: CloudSun },
  { to: "/guide", key: "nav.guide", icon: Sprout },
  { to: "/calendar", key: "nav.calendar", icon: CalendarDays },
  { to: "/market", key: "nav.market", icon: Store },
  { to: "/experts", key: "nav.experts", icon: UserCheck },
  { to: "/tips", key: "nav.tips", icon: Lightbulb },
  { to: "/history", key: "nav.history", icon: History },
  { to: "/scanner", key: "nav.scanner", icon: ScanLine },
  { to: "/crops", key: "nav.crops", icon: Wheat },
  { to: "/library", key: "nav.library", icon: BookOpen },
  { to: "/dashboard", key: "nav.dashboard", icon: BarChart3 },
  { to: "/field-intelligence", key: "nav.field", icon: FlaskConical },
  { to: "/about", key: "nav.about", icon: Info },
];
