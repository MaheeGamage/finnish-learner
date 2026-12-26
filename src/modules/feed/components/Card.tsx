/** The shared frame of a feed card. */
export default function Card({ children }: { children: React.ReactNode }) {
  return <article className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">{children}</article>;
}
