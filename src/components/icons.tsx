import type { SVGProps } from "react";

type IconProps = Omit<SVGProps<SVGSVGElement>, "children"> & { size?: number };

function Svg({ size = 20, ...props }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.75}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
      {...props}
    />
  );
}

/* --------------------------------------------------------------- statuses --- */

export function IconNotStarted(props: IconProps) {
  return (
    <Svg {...props}>
      <circle cx="12" cy="12" r="8.5" strokeDasharray="2.5 3.2" />
    </Svg>
  );
}

export function IconCovered(props: IconProps) {
  return (
    <Svg {...props}>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M8.5 12.4l2.4 2.4 4.6-5" />
    </Svg>
  );
}

export function IconShaky(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="M3.5 13.5c2-4.5 3.6 4.5 5.6 0s3.6 4.5 5.6 0 3.6 4.5 5.6 0" />
    </Svg>
  );
}

export function IconMissed(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="M12 4.5l8 14H4l8-14z" />
      <path d="M12 10v3.6" />
      <path d="M12 16.4h.01" />
    </Svg>
  );
}

/* ------------------------------------------------------------------- nav --- */

export function IconToday(props: IconProps) {
  return (
    <Svg {...props}>
      <circle cx="12" cy="12" r="8.5" />
      <circle cx="12" cy="12" r="3" />
    </Svg>
  );
}

export function IconGaps(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="M4 6.5h16" />
      <path d="M4 12h9" />
      <path d="M4 17.5h6" />
      <circle cx="18" cy="17.5" r="2.5" />
    </Svg>
  );
}

export function IconSyllabus(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="M6 4.5h9.5A2.5 2.5 0 0118 7v12.5H8.5A2.5 2.5 0 016 17V4.5z" />
      <path d="M9.5 8.5h5" />
      <path d="M9.5 12h5" />
      <path d="M9.5 15.5h3" />
    </Svg>
  );
}

/* ------------------------------------------------------------------ other --- */

export function IconCompass(props: IconProps) {
  return (
    <Svg {...props}>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M15.2 8.8l-2 5.2-5.2 2 2-5.2 5.2-2z" />
    </Svg>
  );
}

export function IconLock(props: IconProps) {
  return (
    <Svg {...props}>
      <rect x="5" y="10.5" width="14" height="9" rx="2" />
      <path d="M8.5 10.5V8a3.5 3.5 0 017 0v2.5" />
    </Svg>
  );
}

export function IconArrowLeft(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="M15 5l-7 7 7 7" />
    </Svg>
  );
}

export function IconArrowRight(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="M9 5l7 7-7 7" />
    </Svg>
  );
}

export function IconCheck(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="M5 12.5l4.2 4.2L19 7" />
    </Svg>
  );
}

export function IconClose(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="M6 6l12 12" />
      <path d="M18 6L6 18" />
    </Svg>
  );
}
