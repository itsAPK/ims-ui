type BadgeVariant = "green" | "red" | "blue" | "yellow" | "gray" | "purple";

interface BadgeProps {
  label: string;
  variant?: BadgeVariant;
}

const variantClasses: Record<BadgeVariant, string> = {
  green: "bg-emerald-50 text-emerald-700 ring-emerald-600/20",
  red: "bg-red-50 text-red-700 ring-red-600/20",
  blue: "bg-blue-50 text-blue-700 ring-blue-600/20",
  yellow: "bg-yellow-50 text-yellow-700 ring-yellow-600/20",
  gray: "bg-gray-50 text-gray-700 ring-gray-600/20",
  purple: "bg-purple-50 text-purple-700 ring-purple-600/20",
};

export default function Badge({ label, variant = "gray" }: BadgeProps) {
  return (
    <span
      className={[
        "inline-flex items-center rounded-md px-2 py-1 text-xs font-medium ring-1 ring-inset",
        variantClasses[variant],
      ].join(" ")}
    >
      {label}
    </span>
  );
}
