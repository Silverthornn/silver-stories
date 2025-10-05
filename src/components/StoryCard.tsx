import { Clock, BookOpen } from 'lucide-react';
import type { Database } from '../lib/database.types';

type Story = Database['public']['Tables']['stories']['Row'];
type Category = Database['public']['Tables']['categories']['Row'];

interface StoryCardProps {
  story: Story;
  category?: Category;
  onClick: () => void;
}

export function StoryCard({ story, category, onClick }: StoryCardProps) {
  const formattedDate = story.published_at
    ? new Date(story.published_at).toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
      })
    : 'Draft';

  return (
    <article
      onClick={onClick}
      className="group bg-white dark:bg-gray-800 rounded-xl shadow-md hover:shadow-xl transition-all duration-300 cursor-pointer overflow-hidden border border-gray-200 dark:border-gray-700"
    >
      {story.cover_image_url && (
        <div className="aspect-video w-full overflow-hidden bg-gray-200 dark:bg-gray-700">
          <img
            src={story.cover_image_url}
            alt={story.title}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
          />
        </div>
      )}

      <div className="p-6">
        {category && (
          <span className="inline-block px-3 py-1 mb-3 text-xs font-semibold rounded-full bg-slate-100 dark:bg-slate-700 text-slate-700 dark:text-slate-300">
            {category.name}
          </span>
        )}

        <h3 className="text-xl font-bold text-gray-900 dark:text-gray-100 mb-2 group-hover:text-slate-600 dark:group-hover:text-slate-400 transition-colors line-clamp-2">
          {story.title}
        </h3>

        {story.excerpt && (
          <p className="text-gray-600 dark:text-gray-400 mb-4 line-clamp-3">
            {story.excerpt}
          </p>
        )}

        <div className="flex items-center justify-between text-sm text-gray-500 dark:text-gray-500">
          <div className="flex items-center space-x-4">
            <span className="flex items-center space-x-1">
              <Clock className="w-4 h-4" />
              <span>{story.reading_time} min read</span>
            </span>
            {story.is_series && (
              <span className="flex items-center space-x-1">
                <BookOpen className="w-4 h-4" />
                <span>Part {story.series_order}</span>
              </span>
            )}
          </div>
          <span>{formattedDate}</span>
        </div>
      </div>
    </article>
  );
}
