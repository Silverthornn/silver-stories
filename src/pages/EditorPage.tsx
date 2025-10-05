import { useEffect, useState, useCallback } from 'react';
import { ArrowLeft, Save, Eye, FileText, AlertCircle, CheckCircle } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';
import { slugify, estimateReadingTime } from '../utils/slugify';
import type { Database } from '../lib/database.types';

type Story = Database['public']['Tables']['stories']['Row'];
type Category = Database['public']['Tables']['categories']['Row'];

interface EditorPageProps {
  storyId?: string;
  onNavigate: (page: string) => void;
}

export function EditorPage({ storyId, onNavigate }: EditorPageProps) {
  const { user, isAdmin } = useAuth();
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [excerpt, setExcerpt] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [coverImageUrl, setCoverImageUrl] = useState('');
  const [isSeries, setIsSeries] = useState(false);
  const [seriesOrder, setSeriesOrder] = useState(0);
  const [status, setStatus] = useState<'draft' | 'published'>('draft');
  const [categories, setCategories] = useState<Category[]>([]);
  const [saving, setSaving] = useState(false);
  const [saveMessage, setSaveMessage] = useState('');
  const [error, setError] = useState('');
  const [lastSaved, setLastSaved] = useState<Date | null>(null);

  useEffect(() => {
    if (!isAdmin) {
      onNavigate('home');
      return;
    }

    loadCategories();
    if (storyId) {
      loadStory();
    }
  }, [storyId, isAdmin]);

  useEffect(() => {
    const autoSaveTimer = setTimeout(() => {
      if (title && content && !saving) {
        handleAutoSave();
      }
    }, 3000);

    return () => clearTimeout(autoSaveTimer);
  }, [title, content, excerpt, categoryId, coverImageUrl, isSeries, seriesOrder]);

  const loadCategories = async () => {
    try {
      const { data, error } = await supabase
        .from('categories')
        .select('*')
        .order('name');

      if (error) throw error;
      setCategories(data || []);
      if (data && data.length > 0 && !categoryId) {
        setCategoryId(data[0].id);
      }
    } catch (err) {
      console.error('Error loading categories:', err);
    }
  };

  const loadStory = async () => {
    if (!storyId) return;

    try {
      const { data, error } = await supabase
        .from('stories')
        .select('*')
        .eq('id', storyId)
        .maybeSingle();

      if (error) throw error;
      if (data) {
        setTitle(data.title);
        setContent(data.content);
        setExcerpt(data.excerpt);
        setCategoryId(data.category_id || '');
        setCoverImageUrl(data.cover_image_url);
        setIsSeries(data.is_series);
        setSeriesOrder(data.series_order);
        setStatus(data.status);
      }
    } catch (err) {
      console.error('Error loading story:', err);
      setError('Failed to load story');
    }
  };

  const handleAutoSave = useCallback(async () => {
    if (!title || !user) return;

    try {
      setSaving(true);
      setError('');

      const slug = slugify(title);
      const readingTime = estimateReadingTime(content);

      const storyData = {
        title,
        slug,
        content,
        excerpt,
        author_id: user.id,
        category_id: categoryId || null,
        cover_image_url: coverImageUrl,
        is_series: isSeries,
        series_order: seriesOrder,
        reading_time: readingTime,
        status: 'draft' as const,
      };

      if (storyId) {
        const { error } = await supabase
          .from('stories')
          .update(storyData)
          .eq('id', storyId);

        if (error) throw error;
      } else {
        const { data, error } = await supabase
          .from('stories')
          .insert(storyData)
          .select()
          .single();

        if (error) throw error;
        if (data) {
          window.history.replaceState({}, '', `?editor=${data.id}`);
        }
      }

      setLastSaved(new Date());
      setSaveMessage('Auto-saved');
      setTimeout(() => setSaveMessage(''), 2000);
    } catch (err: any) {
      console.error('Auto-save error:', err);
    } finally {
      setSaving(false);
    }
  }, [title, content, excerpt, categoryId, coverImageUrl, isSeries, seriesOrder, storyId, user]);

  const handleSave = async (publish: boolean = false) => {
    if (!title || !content || !user) {
      setError('Title and content are required');
      return;
    }

    try {
      setSaving(true);
      setError('');

      const slug = slugify(title);
      const readingTime = estimateReadingTime(content);
      const newStatus = publish ? 'published' : 'draft';

      const storyData = {
        title,
        slug,
        content,
        excerpt,
        author_id: user.id,
        category_id: categoryId || null,
        cover_image_url: coverImageUrl,
        is_series: isSeries,
        series_order: seriesOrder,
        reading_time: readingTime,
        status: newStatus,
        published_at: publish ? new Date().toISOString() : null,
      };

      if (storyId) {
        const { error } = await supabase
          .from('stories')
          .update(storyData)
          .eq('id', storyId);

        if (error) throw error;
      } else {
        const { error } = await supabase
          .from('stories')
          .insert(storyData);

        if (error) throw error;
      }

      setStatus(newStatus);
      setLastSaved(new Date());
      setSaveMessage(publish ? 'Published successfully!' : 'Saved as draft');
      setTimeout(() => setSaveMessage(''), 3000);
    } catch (err: any) {
      console.error('Save error:', err);
      setError(err.message || 'Failed to save story');
    } finally {
      setSaving(false);
    }
  };

  if (!isAdmin) {
    return null;
  }

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-950">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="mb-6 flex items-center justify-between">
          <button
            onClick={() => onNavigate('dashboard')}
            className="flex items-center space-x-2 text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-100 transition-colors"
          >
            <ArrowLeft className="w-5 h-5" />
            <span>Back to Dashboard</span>
          </button>

          <div className="flex items-center space-x-4">
            {lastSaved && (
              <span className="text-sm text-gray-500 dark:text-gray-400">
                Last saved: {lastSaved.toLocaleTimeString()}
              </span>
            )}
            {saveMessage && (
              <div className="flex items-center space-x-2 text-green-600 dark:text-green-400">
                <CheckCircle className="w-4 h-4" />
                <span className="text-sm">{saveMessage}</span>
              </div>
            )}
          </div>
        </div>

        {error && (
          <div className="mb-6 flex items-start space-x-3 p-4 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg">
            <AlertCircle className="w-5 h-5 text-red-600 dark:text-red-400 flex-shrink-0 mt-0.5" />
            <p className="text-sm text-red-600 dark:text-red-400">{error}</p>
          </div>
        )}

        <div className="bg-white dark:bg-gray-800 rounded-xl shadow-lg p-8">
          <div className="space-y-6">
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Title
              </label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Enter story title..."
                className="w-full px-4 py-3 text-2xl font-bold rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 focus:ring-2 focus:ring-slate-500 focus:border-transparent"
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Category
                </label>
                <select
                  value={categoryId}
                  onChange={(e) => setCategoryId(e.target.value)}
                  className="w-full px-4 py-3 rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 focus:ring-2 focus:ring-slate-500 focus:border-transparent"
                >
                  {categories.map((cat) => (
                    <option key={cat.id} value={cat.id}>
                      {cat.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Cover Image URL
                </label>
                <input
                  type="url"
                  value={coverImageUrl}
                  onChange={(e) => setCoverImageUrl(e.target.value)}
                  placeholder="https://example.com/image.jpg"
                  className="w-full px-4 py-3 rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 focus:ring-2 focus:ring-slate-500 focus:border-transparent"
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Excerpt
              </label>
              <textarea
                value={excerpt}
                onChange={(e) => setExcerpt(e.target.value)}
                placeholder="Brief summary or preview..."
                rows={3}
                className="w-full px-4 py-3 rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 focus:ring-2 focus:ring-slate-500 focus:border-transparent resize-none"
              />
            </div>

            <div className="flex items-center space-x-6">
              <label className="flex items-center space-x-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={isSeries}
                  onChange={(e) => setIsSeries(e.target.checked)}
                  className="w-4 h-4 rounded border-gray-300 text-slate-600 focus:ring-slate-500"
                />
                <span className="text-sm font-medium text-gray-700 dark:text-gray-300">
                  Part of a series
                </span>
              </label>

              {isSeries && (
                <div className="flex items-center space-x-2">
                  <label className="text-sm font-medium text-gray-700 dark:text-gray-300">
                    Order:
                  </label>
                  <input
                    type="number"
                    value={seriesOrder}
                    onChange={(e) => setSeriesOrder(parseInt(e.target.value) || 0)}
                    min="0"
                    className="w-20 px-3 py-2 rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 focus:ring-2 focus:ring-slate-500 focus:border-transparent"
                  />
                </div>
              )}
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Content
              </label>
              <textarea
                value={content}
                onChange={(e) => setContent(e.target.value)}
                placeholder="Write your story here..."
                rows={20}
                className="w-full px-4 py-3 rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 focus:ring-2 focus:ring-slate-500 focus:border-transparent resize-none font-serif text-lg leading-relaxed"
              />
              <p className="mt-2 text-sm text-gray-500 dark:text-gray-400">
                Estimated reading time: {estimateReadingTime(content)} minutes
              </p>
            </div>

            <div className="flex items-center justify-between pt-4 border-t border-gray-200 dark:border-gray-700">
              <div className="flex items-center space-x-3">
                <button
                  onClick={() => handleSave(false)}
                  disabled={saving || !title || !content}
                  className="flex items-center space-x-2 px-6 py-3 bg-gray-200 dark:bg-gray-700 text-gray-800 dark:text-gray-200 font-semibold rounded-lg hover:bg-gray-300 dark:hover:bg-gray-600 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                >
                  <Save className="w-5 h-5" />
                  <span>Save Draft</span>
                </button>

                <button
                  onClick={() => handleSave(true)}
                  disabled={saving || !title || !content}
                  className="flex items-center space-x-2 px-6 py-3 bg-slate-600 text-white font-semibold rounded-lg hover:bg-slate-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                >
                  <Eye className="w-5 h-5" />
                  <span>Publish</span>
                </button>
              </div>

              {status === 'published' && (
                <div className="flex items-center space-x-2 text-green-600 dark:text-green-400">
                  <CheckCircle className="w-5 h-5" />
                  <span className="text-sm font-medium">Published</span>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
