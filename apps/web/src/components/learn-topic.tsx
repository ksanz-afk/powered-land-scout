import { BookOpen, Briefcase, Droplets, Home, Truck, type LucideIcon } from "lucide-react";

const TOPICS: Record<string, { label: string; icon: LucideIcon; tint: string; ink: string }> = {
  water: { label: "Water", icon: Droplets, tint: "#e6f0fb", ink: "#2a78d6" },
  jobs: { label: "Jobs", icon: Briefcase, tint: "#e3f4ec", ink: "#178a62" },
  housing: { label: "Housing", icon: Home, tint: "#f6efe3", ink: "#8a6a35" },
  infrastructure: { label: "Roads", icon: Truck, tint: "#eeeeef", ink: "#55555a" },
};
const BASICS = { label: "Basics", icon: BookOpen, tint: "#efedf7", ink: "#5b4fa8" };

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
