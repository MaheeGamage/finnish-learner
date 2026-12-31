import { loadPosts } from '@/modules/content';
import { Feed } from '@/modules/feed';
import TextLinkGate from './TextLinkGate';

export default async function FeedPage() {
  return (
    <main className="min-h-screen bg-gradient-to-b from-blue-50 to-white p-4 sm:p-6">
      <h1 className="sr-only">Feed</h1>
      <TextLinkGate>
        <Feed posts={await loadPosts()} />
      </TextLinkGate>
    </main>
  );
}
