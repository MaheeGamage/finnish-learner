import { redirect } from 'next/navigation';

/** The feed used to be here, before it became the first page. */
export default function OldFeedPage() {
  redirect('/');
}
