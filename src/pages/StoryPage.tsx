import { useEffect, useState } from 'react';
import { ArrowLeft, Clock, Calendar, ChevronLeft, ChevronRight } from 'lucide-react';
import { supabase } from '../lib/supabase';
import type { Database } from '../lib/database.types';

type Story = Database['public']['Tables']['stories']['Row'];
type Category = Database['public']['Tables']['categories']['Row'];

interface StoryPageProps {
  storyId: string;
  onNavigate: (page: string, storyId?: string) => void;
}

export function StoryPage({ storyId, onNavigate }: StoryPageProps) {
  const [story, setStory] = useState<Story | null>(null);
  const [category, setCategory] = useState<Category | null>(null);
  const [nextStory, setNextStory] = useState<Story | null>(null);
  const [prevStory, setPrevStory] = useState<Story | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadStory();
    incrementViewCount();
  }, [storyId]);

  const loadStory = async () => {
    try {
      const { data: storyData, error: storyError } = await supabase
        .from('stories')
        .select('*')
        .eq('id', storyId)
        .eq('status', 'published')
        .maybeSingle();

      if (storyError) throw storyError;
      if (!storyData) {
        onNavigate('home');
        return;
      }

      setStory(storyData);

      if (storyData.category_id) {
        const { data: categoryData } = await supabase
          .from('categories')
          .select('*')
          .eq('id', storyData.category_id)
          .maybeSingle();

        setCategory(categoryData);
      }

      if (storyData.is_series) {
        const { data: nextData } = await supabase
          .from('stories')
          .select('*')
          .eq('status', 'published')
          .eq('is_series', true)
          .gt('series_order', storyData.series_order)
          .order('series_order', { ascending: true })
          .limit(1)
          .maybeSingle();

        const { data: prevData } = await supabase
          .from('stories')
          .select('*')
          .eq('status', 'published')
          .eq('is_series', true)
          .lt('series_order', storyData.series_order)
          .order('series_order', { ascending: false })
          .limit(1)
          .maybeSingle();

        setNextStory(nextData);
        setPrevStory(prevData);
      }
    } catch (error) {
      console.error('Error loading story:', error);
    } finally {
      setLoading(false);
    }
  };

  const incrementViewCount = async () => {
    try {
      await supabase.rpc('increment', {
        row_id: storyId,
      }).catch(() => {
        supabase
          .from('stories')
          .select('view_count')
          .eq('id', storyId)
          .maybeSingle()
          .then(({ data }) => {
            if (data) {
              supabase
                .from('stories')
                .update({ view_count: data.view_count + 1 })
                .eq('id', storyId);
            }
          });
      });
    } catch (error) {
      console.error('Error incrementing view count:', error);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-slate-600"></div>
      </div>
    );
  }

  if (!story) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-12">
        <p className="text-center text-gray-600 dark:text-gray-400">Story not found</p>
      </div>
    );
  }

  const formattedDate = story.published_at
    ? new Date(story.published_at).toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
      })
    : '';

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-950">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <button
          onClick={() => onNavigate('home')}
          className="flex items-center space-x-2 text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-100 mb-6 transition-colors"
        >
          <ArrowLeft className="w-5 h-5" />
          <span>Back to Stories</span>
        </button>

        <article className="bg-white dark:bg-gray-800 rounded-xl shadow-lg overflow-hidden">
          {story.cover_image_url && (
            <div className="aspect-video w-full overflow-hidden bg-gray-200 dark:bg-gray-700">
              <img
                src={story.cover_image_url}
                alt={story.title}
                className="w-full h-full object-cover"
              />
            </div>
          )}

          <div className="p-8 md:p-12">
            <div className="mb-6">
              {category && (
                <span className="inline-block px-3 py-1 mb-4 text-sm font-semibold rounded-full bg-slate-100 dark:bg-slate-700 text-slate-700 dark:text-slate-300">
                  {category.name}
                </span>
              )}

              <h1 className="text-4xl md:text-5xl font-bold text-gray-900 dark:text-gray-100 mb-4">
                {story.title}
              </h1>

              <div className="flex flex-wrap items-center gap-4 text-sm text-gray-600 dark:text-gray-400">
                <span className="flex items-center space-x-2">
                  <Clock className="w-4 h-4" />
                  <span>{story.reading_time} min read</span>
                </span>
                {formattedDate && (
                  <span className="flex items-center space-x-2">
                    <Calendar className="w-4 h-4" />
                    <span>{formattedDate}</span>
                  </span>
                )}
              </div>
            </div>

            <div className="prose prose-lg dark:prose-invert max-w-none">
              {story.content.split('\n').map((paragraph, index) => (
                <p key={index} className="mb-4 text-gray-700 dark:text-gray-300 leading-relaxed">
                  {paragraph}
                </p>
              ))}
            </div>
          </div>
        </article>

        {(prevStory || nextStory) && (
          <div className="mt-8 grid grid-cols-1 md:grid-cols-2 gap-4">
            {prevStory ? (
              <button
                onClick={() => onNavigate('story', prevStory.id)}
                className="flex items-center space-x-3 p-6 bg-white dark:bg-gray-800 rounded-lg shadow hover:shadow-lg transition-shadow text-left"
              >
                <ChevronLeft className="w-6 h-6 text-slate-600 dark:text-slate-400 flex-shrink-0" />
                <div>
                  <p className="text-sm text-gray-600 dark:text-gray-400 mb-1">Previous</p>
                  <p className="font-semibold text-gray-900 dark:text-gray-100 line-clamp-2">
                    {prevStory.title}
                  </p>
                </div>
              </button>
            ) : (
              <div></div>
            )}

            {nextStory && (
              <button
                onClick={() => onNavigate('story', nextStory.id)}
                className="flex items-center space-x-3 p-6 bg-white dark:bg-gray-800 rounded-lg shadow hover:shadow-lg transition-shadow text-right ml-auto"
              >
                <div>
                  <p className="text-sm text-gray-600 dark:text-gray-400 mb-1">Next</p>
                  <p className="font-semibold text-gray-900 dark:text-gray-100 line-clamp-2">
                    {nextStory.title}
                  </p>
                </div>
                <ChevronRight className="w-6 h-6 text-slate-600 dark:text-slate-400 flex-shrink-0" />
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
