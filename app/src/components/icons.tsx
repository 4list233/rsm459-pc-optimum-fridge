/**
 * One consistent inline-SVG icon set (build brief item 3: "any icons as one consistent set").
 * 24x24 viewBox, single 1.75px stroke, currentColor, no fill — used only by BottomNav so the
 * seven tabs read as a real app's tab bar instead of a plain text list. Every icon is
 * `aria-hidden` wherever it's used; the tab's accessible name stays the label text alone.
 */
import type { ReactNode, SVGProps } from 'react';

function Icon({ children, ...props }: SVGProps<SVGSVGElement> & { children: ReactNode }) {
  return (
    <svg
      viewBox="0 0 24 24"
      width="20"
      height="20"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.75}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      {...props}
    >
      {children}
    </svg>
  );
}

export function CheckoutIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <Icon {...props}>
      <circle cx="9" cy="20" r="1.4" />
      <circle cx="17" cy="20" r="1.4" />
      <path d="M2.5 3.5h2.3L7.3 15a2 2 0 0 0 2 1.6h7.4a2 2 0 0 0 2-1.6l1.4-7.5H6" />
    </Icon>
  );
}

export function FridgeIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <Icon {...props}>
      <rect x="5" y="2" width="14" height="20" rx="2" />
      <line x1="5" y1="10" x2="19" y2="10" />
      <line x1="8" y1="5" x2="8" y2="7.5" />
      <line x1="8" y1="13" x2="8" y2="15.5" />
    </Icon>
  );
}

export function TonightIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <Icon {...props}>
      <path d="M20 14.5A8 8 0 1 1 9.5 4a6.3 6.3 0 0 0 10.5 10.5Z" />
    </Icon>
  );
}

export function ShopListIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <Icon {...props}>
      <rect x="4" y="3.5" width="16" height="17" rx="2" />
      <line x1="8" y1="8" x2="16" y2="8" />
      <line x1="8" y1="12.5" x2="16" y2="12.5" />
      <line x1="8" y1="17" x2="13" y2="17" />
    </Icon>
  );
}

export function NextWeekIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <Icon {...props}>
      <rect x="3.5" y="4.5" width="17" height="16" rx="2" />
      <line x1="3.5" y1="9.5" x2="20.5" y2="9.5" />
      <line x1="8" y1="2.5" x2="8" y2="6.5" />
      <line x1="16" y1="2.5" x2="16" y2="6.5" />
    </Icon>
  );
}

export function SavingsIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <Icon {...props}>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M12 7.5v9M14.8 9.8c0-1.1-1.2-2-2.8-2s-2.8.9-2.8 2 1.2 1.6 2.8 1.8c1.6.2 2.8.7 2.8 1.9s-1.2 2-2.8 2-2.8-.9-2.8-2" />
    </Icon>
  );
}

export function SettingsIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <Icon {...props}>
      <circle cx="12" cy="12" r="3" />
      <path d="M19.4 13.5a7.6 7.6 0 0 0 0-3l1.9-1.5-2-3.4-2.2.9a7.6 7.6 0 0 0-2.6-1.5L14 2.5h-4l-.5 2.5a7.6 7.6 0 0 0-2.6 1.5l-2.2-.9-2 3.4L4.6 10.5a7.6 7.6 0 0 0 0 3l-1.9 1.5 2 3.4 2.2-.9a7.6 7.6 0 0 0 2.6 1.5l.5 2.5h4l.5-2.5a7.6 7.6 0 0 0 2.6-1.5l2.2.9 2-3.4Z" />
    </Icon>
  );
}

/**
 * App-shell icon set (PC Optimum restyle): Home / Card / Cart tabs, back/close/history/send
 * chrome, and a chevron — same 24x24 / single-stroke / currentColor convention as above, used
 * by PcoBottomNav, MyFridgeShell and AiAssistant. All original line art, not traced from the
 * real app's icons.
 */

export function HomeTabIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <Icon {...props}>
      <path d="M4 11.5 12 4l8 7.5" />
      <path d="M6 10v9.5h12V10" />
      <line x1="10" y1="19.5" x2="10" y2="14.5" />
      <line x1="14" y1="19.5" x2="14" y2="14.5" />
    </Icon>
  );
}

export function CardTabIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <Icon {...props}>
      <rect x="2.5" y="5.5" width="19" height="13" rx="2" />
      <line x1="2.5" y1="9.5" x2="21.5" y2="9.5" />
      <line x1="5.5" y1="14.5" x2="10.5" y2="14.5" />
    </Icon>
  );
}

export function CartTabIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <Icon {...props}>
      <circle cx="9.5" cy="20" r="1.3" />
      <circle cx="17" cy="20" r="1.3" />
      <path d="M2.5 3.5h2.3L7.3 15a2 2 0 0 0 2 1.6h7.4a2 2 0 0 0 2-1.6l1.4-7.5H6" />
    </Icon>
  );
}

export function BackArrowIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <Icon {...props}>
      <line x1="19" y1="12" x2="5" y2="12" />
      <polyline points="11 6 5 12 11 18" />
    </Icon>
  );
}

export function CloseIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <Icon {...props}>
      <line x1="6" y1="6" x2="18" y2="18" />
      <line x1="18" y1="6" x2="6" y2="18" />
    </Icon>
  );
}

export function HistoryIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <Icon {...props}>
      <path d="M3.5 12a8.5 8.5 0 1 0 2.6-6.1" />
      <polyline points="3 4 3.5 8.5 8 8" />
      <polyline points="12 7.5 12 12 15.5 14" />
    </Icon>
  );
}

export function SendIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <Icon {...props}>
      <line x1="12" y1="19" x2="12" y2="6" />
      <polyline points="6 11 12 5 18 11" />
    </Icon>
  );
}

export function ChevronRightIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <Icon {...props}>
      <polyline points="9 5 16 12 9 19" />
    </Icon>
  );
}

export function ScanBarcodeIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <Icon {...props}>
      <path d="M3.5 7.5v-2a2 2 0 0 1 2-2h2" />
      <path d="M16.5 3.5h2a2 2 0 0 1 2 2v2" />
      <path d="M20.5 16.5v2a2 2 0 0 1-2 2h-2" />
      <path d="M7.5 20.5h-2a2 2 0 0 1-2-2v-2" />
      <line x1="7" y1="8" x2="7" y2="16" />
      <line x1="10" y1="8" x2="10" y2="16" />
      <line x1="13" y1="8" x2="13" y2="16" />
      <line x1="16" y1="8" x2="16" y2="16" />
      <line x1="17.5" y1="8" x2="17.5" y2="16" />
    </Icon>
  );
}

/**
 * Review finding #5: the previous 4-petal "spark" shape was an organic red/pink cluster
 * that read too close to PC Optimum's own flower mark, and its outer petal path clipped
 * outside the 0-32 viewBox. Replaced with a clearly original, fully-inside-the-viewBox
 * geometric mark — a rounded navy square (reusing --color-accent, the same primary-action
 * navy used everywhere else) containing a simple white outlined fridge (echoing
 * FridgeIcon's own shape below, so it reads as "fridge assistant" at a glance) with a small
 * 4-point spark at its top-right corner as the one "AI" cue. No petals, no blobs. Used by
 * PcoBottomNav's round button, AiAssistant's greeting, and the "Thinking…" indicator.
 */
export function AiMark(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 32 32" aria-hidden="true" {...props}>
      <rect x="2" y="2" width="28" height="28" rx="8" fill="var(--color-ai-mark-bg)" />
      <rect x="10" y="7" width="12" height="18" rx="2" fill="none" stroke="#ffffff" strokeWidth="1.75" />
      <line x1="10" y1="14" x2="22" y2="14" stroke="#ffffff" strokeWidth="1.75" />
      <line x1="13" y1="10" x2="13" y2="12" stroke="#ffffff" strokeWidth="1.75" strokeLinecap="round" />
      <line x1="13" y1="17" x2="13" y2="19" stroke="#ffffff" strokeWidth="1.75" strokeLinecap="round" />
      <path
        d="M24.5 3.5 L25.5 6 L28 7 L25.5 8 L24.5 10.5 L23.5 8 L21 7 L23.5 6 Z"
        fill="var(--color-ai-mark-spark)"
      />
    </svg>
  );
}

/* ---------- UI polish pass (parts/rex-ui-polish.md) — same 24px single-stroke set ---------- */

export function ClockIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <Icon {...props}>
      <circle cx="12" cy="12" r="8.5" />
      <polyline points="12 7.5 12 12 15 14" />
    </Icon>
  );
}

export function LeafIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <Icon {...props}>
      <path d="M5 19c0-8 5-13 14-14-1 9-6 14-14 14z" />
      <line x1="5" y1="19" x2="12" y2="12" />
    </Icon>
  );
}

export function BoltIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <Icon {...props}>
      <polygon points="13 3 5 14 11 14 10 21 19 10 13 10 13 3" />
    </Icon>
  );
}

export function CheckCircleIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <Icon {...props}>
      <circle cx="12" cy="12" r="9" />
      <polyline points="8 12.5 11 15.5 16.5 9.5" />
    </Icon>
  );
}

export function PlusIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <Icon {...props}>
      <line x1="12" y1="5" x2="12" y2="19" />
      <line x1="5" y1="12" x2="19" y2="12" />
    </Icon>
  );
}

export function CameraIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <Icon {...props}>
      <path d="M4 8h3l2-3h6l2 3h3v11H4z" />
      <circle cx="12" cy="13" r="3.5" />
    </Icon>
  );
}

export function SnowflakeIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <Icon {...props}>
      <line x1="12" y1="3" x2="12" y2="21" />
      <line x1="4.2" y1="7.5" x2="19.8" y2="16.5" />
      <line x1="4.2" y1="16.5" x2="19.8" y2="7.5" />
      <polyline points="9.5 4.5 12 6.5 14.5 4.5" />
      <polyline points="9.5 19.5 12 17.5 14.5 19.5" />
    </Icon>
  );
}

/** AI tab: a four-point spark with a small one beside it — single stroke like the rest. */
export function SparkleIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <Icon {...props}>
      <path d="M10 3.5 11.8 8.2 16.5 10 11.8 11.8 10 16.5 8.2 11.8 3.5 10 8.2 8.2Z" />
      <path d="M18 14.5 18.9 16.6 21 17.5 18.9 18.4 18 20.5 17.1 18.4 15 17.5 17.1 16.6Z" />
    </Icon>
  );
}
