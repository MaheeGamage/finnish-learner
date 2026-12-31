/** The shared frame of a feed card. */
export default function Card({ children }: { children: React.ReactNode }) {
  return <article className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">{children}</article>;
}

interface CardHeaderProps {
  emoji: string;
  title: string;
  /** A smaller line under the title. */
  subtitle?: string;
  /** A small label at the end. */
  badge?: string;
}

/** Who or what a text is from. */
export function CardHeader({ emoji, title, subtitle, badge }: CardHeaderProps) {
  return (
    <header className="mb-3 flex items-center gap-3">
      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-indigo-50 text-xl" aria-hidden>
        {emoji}
      </span>
      <span className="min-w-0 flex-1 font-semibold text-gray-900">
        {title}
        {subtitle && <span className="block text-sm font-normal text-gray-600">{subtitle}</span>}
      </span>
      {badge && <span className="rounded-full bg-gray-100 px-2 py-0.5 text-xs font-medium text-gray-600">{badge}</span>}
    </header>
  );
}
