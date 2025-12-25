import { useState, useEffect, useRef } from 'react';
import { Copy, Check, Trash2, GripVertical, Search, X } from 'lucide-react';
import { supabase, Prompt } from '../lib/supabase';

interface PromptListProps {
  refresh: number;
}

export const PromptList = ({ refresh }: PromptListProps) => {
  const [prompts, setPrompts] = useState<Prompt[]>([]);
  const [filteredPrompts, setFilteredPrompts] = useState<Prompt[]>([]);
  const [loading, setLoading] = useState(true);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editHeading, setEditHeading] = useState('');
  const [editText, setEditText] = useState('');
  const [editError, setEditError] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [draggedId, setDraggedId] = useState<string | null>(null);
  const [deleteLoading, setDeleteLoading] = useState<string | null>(null);
  const editRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    loadPrompts();
  }, [refresh]);

  useEffect(() => {
    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase();
      const filtered = prompts.filter(
        (p) =>
          p.heading.toLowerCase().includes(query) ||
          p.prompt_text.toLowerCase().includes(query)
      );
      setFilteredPrompts(filtered);
    } else {
      setFilteredPrompts(prompts);
    }
  }, [searchQuery, prompts]);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (editRef.current && !editRef.current.contains(event.target as Node)) {
        handleSaveEdit();
      }
    };

    if (editingId) {
      document.addEventListener('mousedown', handleClickOutside);
    }

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [editingId, editHeading, editText]);

  const loadPrompts = async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from('prompts')
      .select('*')
      .order('sort_order', { ascending: true });

    if (!error && data) {
      setPrompts(data);
      setFilteredPrompts(data);
    }
    setLoading(false);
  };

  const copyToClipboard = async (text: string, id: string) => {
    await navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const handleEdit = (prompt: Prompt) => {
    if (prompt.is_default) return;
    setEditingId(prompt.id);
    setEditHeading(prompt.heading);
    setEditText(prompt.prompt_text);
    setEditError('');
  };

  const handleSaveEdit = async () => {
    if (!editingId) return;

    const wordCount = editHeading.trim().split(/\s+/).filter(Boolean).length;
    if (wordCount > 15) {
      setEditError('Heading must be 15 words or less');
      return;
    }

    if (!editHeading.trim() || !editText.trim()) {
      setEditingId(null);
      setEditError('');
      return;
    }

    await supabase
      .from('prompts')
      .update({
        heading: editHeading.trim(),
        prompt_text: editText.trim(),
      })
      .eq('id', editingId);

    setEditingId(null);
    setEditError('');
    loadPrompts();
  };

  const handleDelete = async (id: string, isDefault: boolean) => {
    if (isDefault) return;

    if (confirm('Are you sure you want to delete this prompt?')) {
      setDeleteLoading(id);
      await supabase.from('prompts').delete().eq('id', id);
      setDeleteLoading(null);
      loadPrompts();
    }
  };

  const handleDragStart = (id: string) => {
    setDraggedId(id);
  };

  const handleDragOver = (e: React.DragEvent, targetId: string) => {
    e.preventDefault();
    if (!draggedId || draggedId === targetId) return;

    const draggedIndex = filteredPrompts.findIndex((p) => p.id === draggedId);
    const targetIndex = filteredPrompts.findIndex((p) => p.id === targetId);

    if (draggedIndex === -1 || targetIndex === -1) return;

    const newPrompts = [...filteredPrompts];
    const [draggedPrompt] = newPrompts.splice(draggedIndex, 1);
    newPrompts.splice(targetIndex, 0, draggedPrompt);

    setFilteredPrompts(newPrompts);
  };

  const handleDragEnd = async () => {
    if (!draggedId) return;

    const updates = filteredPrompts.map((prompt, index) => ({
      id: prompt.id,
      sort_order: index,
    }));

    for (const update of updates) {
      await supabase
        .from('prompts')
        .update({ sort_order: update.sort_order })
        .eq('id', update.id);
    }

    setDraggedId(null);
    loadPrompts();
  };

  if (loading) {
    return (
      <div className="h-full flex items-center justify-center">
        <div className="text-sm text-slate-400">Loading prompts...</div>
      </div>
    );
  }

  return (
    <div className="h-full flex flex-col">
      <div className="flex-shrink-0 p-4 bg-slate-50 border-b border-slate-200">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input
            type="text"
            placeholder="Search prompts..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-10 py-2 text-sm bg-white border border-slate-200 rounded-lg text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
          />
          {searchQuery && (
            <button
              onClick={() => setSearchQuery('')}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      <div className="flex-1 overflow-y-auto">
        <div className="p-4 space-y-3">
          {filteredPrompts.length === 0 ? (
            <div className="text-center py-8 text-sm text-slate-400">
              {searchQuery ? 'No prompts found' : 'No prompts yet'}
            </div>
          ) : (
            filteredPrompts.map((prompt) => (
              <div
                key={prompt.id}
                draggable={!prompt.is_default && !editingId && !searchQuery}
                onDragStart={() => handleDragStart(prompt.id)}
                onDragOver={(e) => handleDragOver(e, prompt.id)}
                onDragEnd={handleDragEnd}
                ref={editingId === prompt.id ? editRef : null}
                className={`group bg-white border border-slate-200 rounded-lg p-4 transition-all ${
                  prompt.is_default || searchQuery
                    ? 'hover:border-blue-300 hover:shadow-sm'
                    : 'cursor-move hover:border-blue-300 hover:shadow-sm'
                } ${draggedId === prompt.id ? 'opacity-50' : ''}`}
              >
                <div className="flex items-start gap-3">
                  {!prompt.is_default && !searchQuery && (
                    <div className="flex-shrink-0 pt-1 opacity-0 group-hover:opacity-100 transition-opacity">
                      <GripVertical className="w-4 h-4 text-slate-400" />
                    </div>
                  )}

                  <div className="flex-1 min-w-0">
                    {editingId === prompt.id ? (
                      <div className="space-y-2">
                        <input
                          type="text"
                          value={editHeading}
                          onChange={(e) => {
                            setEditHeading(e.target.value);
                            setEditError('');
                          }}
                          onKeyDown={(e) => e.key === 'Enter' && handleSaveEdit()}
                          className="w-full px-2 py-1 text-sm font-medium bg-blue-50 border border-blue-300 rounded text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
                          autoFocus
                        />
                        <textarea
                          value={editText}
                          onChange={(e) => setEditText(e.target.value)}
                          rows={3}
                          className="w-full px-2 py-1 text-xs bg-blue-50 border border-blue-300 rounded text-slate-600 focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
                        />
                        {editError && (
                          <div className="text-xs text-red-600 bg-red-50 px-2 py-1 rounded">
                            {editError}
                          </div>
                        )}
                      </div>
                    ) : (
                      <>
                        <h3
                          onClick={() => handleEdit(prompt)}
                          className={`text-sm font-medium text-slate-900 mb-2 ${
                            !prompt.is_default ? 'cursor-pointer hover:text-blue-600' : ''
                          }`}
                        >
                          {prompt.heading}
                        </h3>
                        <p
                          onClick={() => handleEdit(prompt)}
                          className={`text-xs text-slate-600 line-clamp-2 leading-relaxed ${
                            !prompt.is_default ? 'cursor-pointer' : ''
                          }`}
                        >
                          {prompt.prompt_text}
                        </p>
                      </>
                    )}

                    {prompt.is_default && (
                      <div className="mt-2">
                        <span className="inline-block px-2 py-0.5 bg-blue-50 text-blue-700 text-xs font-medium rounded">
                          Example
                        </span>
                      </div>
                    )}
                  </div>

                  <div className="flex-shrink-0 flex items-center gap-1">
                    <button
                      onClick={() => copyToClipboard(prompt.prompt_text, prompt.id)}
                      className="p-1.5 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded transition-all"
                      title="Copy prompt"
                    >
                      {copiedId === prompt.id ? (
                        <Check className="w-4 h-4 text-green-600" />
                      ) : (
                        <Copy className="w-4 h-4" />
                      )}
                    </button>

                    {!prompt.is_default && (
                      <button
                        onClick={() => handleDelete(prompt.id, prompt.is_default)}
                        disabled={deleteLoading === prompt.id}
                        className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                        title="Delete prompt"
                      >
                        <Trash2 className={`w-4 h-4 ${deleteLoading === prompt.id ? 'animate-pulse' : ''}`} />
                      </button>
                    )}
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};
