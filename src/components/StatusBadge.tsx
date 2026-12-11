import type { ComponentType, SVGProps } from "react";
import { STATUS_LABEL, type Status } from "@/lib/types";
import { IconCovered, IconMissed, IconNotStarted, IconShaky } from "./icons";

/**
 * A status is always an icon + a word + a colour. Removing the colour still
 * leaves the meaning, which is the point.
 */
const STYLES: Record<
  Status,
  { className: string; Icon: ComponentType<SVGProps<SVGSVGElement> & { size?: number }> }
> = {
  not_started: {
    className: "border-line bg-neutralTint text-muted",
    Icon: IconNotStarted,
  },
  covered: {
    className: "border-covered/25 bg-coveredTint text-covered",
    Icon: IconCovered,
  },
  shaky: {
    className: "border-shaky/25 bg-shakyTint text-shaky",
    Icon: IconShaky,
  },
  missed: {
    className: "border-missed/25 bg-missedTint text-missed",
    Icon: IconMissed,
  },
};

export default function StatusBadge({
  status,
  size = "default",
}: {
  status: Status;
  size?: "default" | "small";
}) {
  const { className, Icon } = STYLES[status];
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border font-medium ${className} ${
        size === "small" ? "px-2 py-0.5 text-[11.5px]" : "px-2.5 py-1 text-[12.5px]"
      }`}
    >
      <Icon size={size === "small" ? 13 : 15} />
      {STATUS_LABEL[status]}
    </span>
  );
}
