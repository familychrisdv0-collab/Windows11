import React, { useEffect, useState } from 'react';
import { Check, Plus, Star, Sun, Trash2 } from 'lucide-react';

interface TodoItem {
  id: string;
  title: string;
  completed: boolean;
  important: boolean;
  createdAt: number;
}

type TodoFilter = 'all' | 'active' | 'important' | 'completed';

const TODO_STORAGE_KEY = 'win11_todo_v1';

const DEFAULT_TODOS: TodoItem[] = [
  {
    id: 'todo-1',
    title: 'Set up OBS Studio scenes and hotkeys',
    completed: false,
    important: true,
    createdAt: Date.now() - 300000,
  },
  {
    id: 'todo-2',
    title: 'Go live to [ST] Stream Loader',
    completed: false,
    important: false,
    createdAt: Date.now() - 120000,
  },
];

export const TodoApp: React.FC = () => {
  const [items, setItems] = useState<TodoItem[]>(() => {
    try {
      const raw = localStorage.getItem(TODO_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {
      // ignore storage errors
    }
    return DEFAULT_TODOS;
  });
  const [filter, setFilter] = useState<TodoFilter>('all');
  const [draft, setDraft] = useState('');

  useEffect(() => {
    try {
      localStorage.setItem(TODO_STORAGE_KEY, JSON.stringify(items));
    } catch {
      // ignore storage errors
    }
  }, [items]);

  const addTodo = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = draft.trim();
    if (!clean) return;
    setItems((prev) => [
      {
        id: `todo_${Date.now()}`,
        title: clean,
        completed: false,
        important: filter === 'important',
        createdAt: Date.now(),
      },
      ...prev,
    ]);
    setDraft('');
  };

  const toggleComplete = (id: string) => {
    setItems((prev) =>
      prev.map((item) => (item.id === id ? { ...item, completed: !item.completed } : item)),
    );
  };

  const toggleImportant = (id: string) => {
    setItems((prev) =>
      prev.map((item) => (item.id === id ? { ...item, important: !item.important } : item)),
    );
  };

  const removeTodo = (id: string) => {
    setItems((prev) => prev.filter((item) => item.id !== id));
  };

  const visibleItems = items.filter((item) => {
    if (filter === 'active') return !item.completed;
    if (filter === 'important') return item.important;
    if (filter === 'completed') return item.completed;
    return true;
  });

  const todayLabel = new Date().toLocaleDateString([], {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
  });

  return (
    <div className="flex-1 min-h-0 flex bg-[#F5F7FA] dark:bg-[#1E1E1E] text-slate-900 dark:text-slate-100">
      {/* Sidebar */}
      <aside className="w-48 shrink-0 border-r border-black/5 dark:border-white/10 p-3 space-y-1 bg-white/60 dark:bg-[#242424]">
        <div className="px-2 pb-2 mb-2 border-b border-black/5 dark:border-white/10">
          <div className="flex items-center gap-2 text-sm font-semibold">
            <Sun className="w-4 h-4 text-[#0067C0] dark:text-[#60CDFF]" />
            <span>My Day</span>
          </div>
          <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">{todayLabel}</div>
        </div>

        {[
          { id: 'all' as const, label: 'All Tasks', count: items.length },
          { id: 'active' as const, label: 'Active', count: items.filter((i) => !i.completed).length },
          { id: 'important' as const, label: 'Important', count: items.filter((i) => i.important).length },
          { id: 'completed' as const, label: 'Completed', count: items.filter((i) => i.completed).length },
        ].map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setFilter(tab.id)}
            className={`w-full flex items-center justify-between px-3 py-2 rounded-[6px] text-xs font-medium transition-colors ${
              filter === tab.id
                ? 'bg-[#0067C0]/15 text-[#0067C0] dark:text-[#60CDFF] font-semibold'
                : 'hover:bg-black/5 dark:hover:bg-white/5'
            }`}
          >
            <span>{tab.label}</span>
            <span className="text-[11px] tabular-nums text-slate-500 dark:text-slate-400">
              {tab.count}
            </span>
          </button>
        ))}
      </aside>

      {/* Main List */}
      <div className="flex-1 min-w-0 flex flex-col p-5 gap-4 overflow-hidden">
        <form onSubmit={addTodo} className="flex gap-2">
          <input
            type="text"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            placeholder="Add a task..."
            className="flex-1 px-3.5 py-2 rounded-[8px] bg-white dark:bg-[#2B2B2B] border border-black/10 dark:border-white/10 text-xs focus:outline-none focus:ring-2 focus:ring-[#0067C0]"
          />
          <button
            type="submit"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-[8px] bg-[#0067C0] hover:bg-[#1975C8] text-white text-xs font-medium"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add</span>
          </button>
        </form>

        <div className="flex-1 overflow-y-auto space-y-2 pr-1">
          {visibleItems.length === 0 ? (
            <div className="text-xs text-slate-500 dark:text-slate-400 py-8 text-center">
              No tasks in this view.
            </div>
          ) : (
            visibleItems.map((item) => (
              <div
                key={item.id}
                className="flex items-center gap-3 px-3.5 py-2.5 rounded-[8px] bg-white dark:bg-[#2A2A2A] border border-black/5 dark:border-white/10"
              >
                <button
                  type="button"
                  aria-label={item.completed ? 'Mark incomplete' : 'Mark complete'}
                  onClick={() => toggleComplete(item.id)}
                  className={`w-4 h-4 rounded-full border flex items-center justify-center transition-colors ${
                    item.completed
                      ? 'bg-[#0067C0] border-[#0067C0] text-white'
                      : 'border-slate-400 hover:border-[#0067C0]'
                  }`}
                >
                  {item.completed && <Check className="w-3 h-3" />}
                </button>
                <span
                  className={`flex-1 text-xs ${
                    item.completed ? 'line-through text-slate-400' : ''
                  }`}
                >
                  {item.title}
                </span>
                <button
                  type="button"
                  aria-label={item.important ? 'Unstar task' : 'Star task'}
                  onClick={() => toggleImportant(item.id)}
                  className="p-1 rounded hover:bg-black/5 dark:hover:bg-white/10"
                >
                  <Star
                    className={`w-3.5 h-3.5 ${
                      item.important ? 'fill-amber-400 text-amber-400' : 'text-slate-400'
                    }`}
                  />
                </button>
                <button
                  type="button"
                  aria-label="Delete task"
                  onClick={() => removeTodo(item.id)}
                  className="p-1 rounded hover:bg-rose-500/15 text-slate-400 hover:text-rose-500"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};
