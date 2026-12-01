import { BookOpen, Briefcase, Droplets, Home, Landmark, Truck, Volume2, Wind, Zap, type LucideIcon } from "lucide-react";

const TOPICS: Record<string, { label: string; icon: LucideIcon; tint: string; ink: string }> = {
  water: { label: "Water", icon: Droplets, tint: "#E7EEF1", ink: "#3F6F86" },
  jobs: { label: "Jobs", icon: Briefcase, tint: "#DCEBE8", ink: "#1F6F64" },
  housing: { label: "Housing", icon: Home, tint: "#f6efe3", ink: "#8a6a35" },
  infrastructure: { label: "Roads", icon: Truck, tint: "#eeeeef", ink: "#55555a" },
  noise: { label: "Noise", icon: Volume2, tint: "#f3eefb", ink: "#7650ad" },
  health: { label: "Air quality", icon: Wind, tint: "#e7f1f6", ink: "#2d6782" },
  energy_costs: { label: "Power", icon: Zap, tint: "#fdf3dc", ink: "#94680a" },
  local_control: { label: "Local control", icon: Landmark, tint: "#eaeff6", ink: "#43598a" },
};
const BASICS = { label: "Basics", icon: BookOpen, tint: "#e6f3f2", ink: "#2c6e6a" };

export function topicStyle(topic: string) {
  return TOPICS[topic] ?? BASICS;
}

export function readMinutes(words: string[]) {
  const count = words.join(" ").split(/\s+/).length;
  return Math.max(1, Math.ceil(count / 200));
}

export function TopicTile({ topic, size = "md" }: { topic: string; size?: "md" | "lg" }) {
  const t = topicStyle(topic);
  const Icon = t.icon;
  const box = size === "lg" ? "size-14 rounded-2xl" : "size-10 rounded-xl";
  return (
    <span className={`inline-flex ${box} items-center justify-center`} style={{ background: t.tint, color: t.ink }} aria-hidden>
      <Icon className={size === "lg" ? "size-7" : "size-5"} strokeWidth={1.75} />
    </span>
  );
}
