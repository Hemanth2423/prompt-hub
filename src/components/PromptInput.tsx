import { useState } from 'react';
import { Send } from 'lucide-react';
import { supabase } from '../lib/supabase';

interface PromptInputProps {
  onPromptAdded: () => void;
}

export const PromptInput = ({ onPromptAdded }: PromptInputProps) => {
  const [heading, setHeading] = useState('');
  const [promptText, setPromptText] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const validateHeading = (text: string) => {
    const wordCount = text.trim().split(/\s+/).filter(Boolean).length;
    return wordCount <= 15;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!heading.trim() || !promptText.trim()) {
      setError('Both heading and prompt text are required');
      return;
    }

    if (!validateHeading(heading)) {
      setError('Heading must be 15 words or less');
      return;
    }

    setLoading(true);

    const { data: existingPrompts } = await supabase
      .from('prompts')
      .select('sort_order')
      .order('sort_order', { ascending: false })
      .limit(1);

    const maxSortOrder = existingPrompts?.[0]?.sort_order ?? 0;

    const { data: { user } } = await supabase.auth.getUser();

    const { error: insertError } = await supabase.from('prompts').insert({
      user_id: user?.id,
      heading: heading.trim(),
      prompt_text: promptText.trim(),
      is_default: false,
      sort_order: maxSortOrder + 1,
    });

    setLoading(false);

    if (insertError) {
      setError(insertError.message);
      return;
    }

    setHeading('');
    setPromptText('');
    onPromptAdded();
  };

  return (
    <div className="border-t border-slate-200 bg-white p-4">
      <form onSubmit={handleSubmit} className="space-y-3">
        <div>
          <input
            type="text"
            placeholder="Heading (max 15 words)..."
            value={heading}
            onChange={(e) => setHeading(e.target.value)}
            className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
          />
        </div>

        <div className="flex gap-2">
          <input
            type="text"
            placeholder="Type to add prompt..."
            value={promptText}
            onChange={(e) => setPromptText(e.target.value)}
            className="flex-1 px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
          />
          <button
            type="submit"
            disabled={loading || !heading.trim() || !promptText.trim()}
            className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed transition-all flex items-center gap-2"
          >
            <Send className="w-4 h-4" />
          </button>
        </div>

        {error && (
          <div className="text-xs text-red-600 bg-red-50 px-3 py-2 rounded-lg">
            {error}
          </div>
        )}
      </form>
    </div>
  );
};
