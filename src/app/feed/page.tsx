import type { Metadata } from 'next';
import { loadPosts } from '@/modules/content';
import { Feed } from '@/modules/feed';

export const metadata: Metadata = { title: 'Feed | Finnish Learner' };

export default async function FeedPage() {
  return (
    <main className="min-h-screen bg-gradient-to-b from-blue-50 to-white p-4 sm:p-6">
      <h1 className="sr-only">Feed</h1>
      <Feed posts={await loadPosts()} />
    </main>
  );
}
