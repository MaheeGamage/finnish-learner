/** Marks a text as read. Until it's tapped, the text comes back. */
export default function DoneButton({ done, onDone }: { done: boolean; onDone: () => void }) {
  if (done) return <span role="status" className="px-3 py-2 font-medium text-emerald-700">✓ Done</span>;
  return (
    <button
      type="button"
      onClick={onDone}
      className="rounded-xl bg-indigo-600 px-5 py-2 font-semibold text-white hover:bg-indigo-700"
    >
      Done
    </button>
  );
}
