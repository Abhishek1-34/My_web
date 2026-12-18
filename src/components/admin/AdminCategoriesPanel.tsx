import { FormEvent, useState } from 'react';
import { Check, Edit3, FolderPlus, Layers, Trash2, X } from 'lucide-react';
import { FileItem } from '../../types/file';

interface AdminCategoriesPanelProps {
  categories: string[];
  files: FileItem[];
  onCreateCategory: (name: string) => void;
  onRenameCategory: (oldName: string, newName: string) => void;
  onDeleteCategory: (name: string) => void;
}

export function AdminCategoriesPanel({
  categories,
  files,
  onCreateCategory,
  onRenameCategory,
  onDeleteCategory,
}: AdminCategoriesPanelProps) {
  const [newCategoryName, setNewCategoryName] = useState('');
  const [createError, setCreateError] = useState('');

  const [editingName, setEditingName] = useState<string | null>(null);
  const [renameDraft, setRenameDraft] = useState('');
  const [renameError, setRenameError] = useState('');

  const [deletingName, setDeletingName] = useState<string | null>(null);

  const countFilesInCategory = (cat: string) =>
    files.filter((f) => f.category === cat).length;

  const handleCreate = (e: FormEvent) => {
    e.preventDefault();
    setCreateError('');
    const trimmed = newCategoryName.trim();

    if (!trimmed) {
      setCreateError('Enter a category name.');
      return;
    }
    if (trimmed.toLowerCase() === 'all') {
      setCreateError('"All" is reserved for the public catalog filter.');
      return;
    }
    if (categories.some((c) => c.toLowerCase() === trimmed.toLowerCase())) {
      setCreateError(`Category "${trimmed}" already exists.`);
      return;
    }

    onCreateCategory(trimmed);
    setNewCategoryName('');
  };

  const startRename = (cat: string) => {
    setEditingName(cat);
    setRenameDraft(cat);
    setRenameError('');
    setDeletingName(null);
  };

  const commitRename = (oldName: string) => {
    const trimmed = renameDraft.trim();
    if (!trimmed) {
      setRenameError('Category name cannot be empty.');
      return;
    }
    if (trimmed.toLowerCase() === 'all') {
      setRenameError('"All" is a reserved label.');
      return;
    }
    if (
      trimmed.toLowerCase() !== oldName.toLowerCase() &&
      categories.some((c) => c.toLowerCase() === trimmed.toLowerCase())
    ) {
      setRenameError(`Category "${trimmed}" already exists.`);
      return;
    }

    onRenameCategory(oldName, trimmed);
    setEditingName(null);
    setRenameError('');
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[#F5F5FA]">Manage Categories</h1>
        <p className="mt-1 text-sm text-slate-400">
          Create, rename, or remove categories. Changes sync immediately to the public filter bar and the Add/Edit File selector.
        </p>
      </div>

      {/* Add Category Card */}
      <form onSubmit={handleCreate} className="glass-panel rounded-2xl p-6 space-y-3">
        <div className="flex items-center gap-2 text-sm font-semibold text-[#F5F5FA]">
          <FolderPlus className="w-4 h-4 text-violet-400" aria-hidden="true" />
          Add Custom Category
        </div>

        <div className="flex flex-col sm:flex-row gap-3">
          <input
            type="text"
            value={newCategoryName}
            onChange={(e) => {
              setNewCategoryName(e.target.value);
              if (createError) setCreateError('');
            }}
            placeholder="e.g. Mods, Configs, Packs, Wallpapers"
            maxLength={32}
            className="flex-1 px-3.5 py-2.5 text-sm glass-input rounded-xl text-[#F5F5FA] placeholder:text-slate-500 focus:outline-none"
          />
          <button
            type="submit"
            className="px-5 py-2.5 text-xs font-semibold rounded-xl btn-brand whitespace-nowrap cursor-pointer"
          >
            Create Category
          </button>
        </div>

        {createError && (
          <p role="alert" className="text-xs text-rose-400">
            {createError}
          </p>
        )}
      </form>

      {/* Active Categories Table */}
      <div className="glass-panel rounded-2xl overflow-hidden">
        <div className="px-6 py-4 border-b border-white/[0.08] flex items-center justify-between">
          <div className="flex items-center gap-2 text-sm font-semibold text-[#F5F5FA]">
            <Layers className="w-4 h-4 text-violet-400" aria-hidden="true" />
            Active Categories
          </div>
          <span className="text-xs font-tabular text-slate-400">
            {categories.length} total
          </span>
        </div>

        {renameError && (
          <div className="px-6 py-2.5 text-xs text-rose-300 bg-rose-500/10 border-b border-rose-500/20">
            {renameError}
          </div>
        )}

        <div className="divide-y divide-white/[0.06]">
          {categories.map((cat) => {
            const fileCount = countFilesInCategory(cat);
            const isEditing = editingName === cat;
            const isDeleting = deletingName === cat;
            const canDelete = categories.length > 1;

            return (
              <div
                key={cat}
                className="px-6 py-3.5 flex flex-wrap items-center justify-between gap-4 hover:bg-white/[0.025] transition-colors"
              >
                <div className="flex-1 min-w-[200px]">
                  {isEditing ? (
                    <div className="flex items-center gap-2 max-w-sm">
                      <input
                        type="text"
                        value={renameDraft}
                        onChange={(e) => {
                          setRenameDraft(e.target.value);
                          if (renameError) setRenameError('');
                        }}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            commitRename(cat);
                          }
                          if (e.key === 'Escape') {
                            setEditingName(null);
                            setRenameError('');
                          }
                        }}
                        autoFocus
                        maxLength={32}
                        className="flex-1 px-3 py-1.5 text-sm glass-input rounded-lg text-[#F5F5FA] focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={() => commitRename(cat)}
                        aria-label="Save category name"
                        className="p-1.5 text-emerald-400 hover:bg-emerald-500/15 rounded-lg cursor-pointer"
                      >
                        <Check className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setEditingName(null);
                          setRenameError('');
                        }}
                        aria-label="Cancel rename"
                        className="p-1.5 text-slate-400 hover:text-white rounded-lg cursor-pointer"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                  ) : (
                    <div className="flex items-center gap-3">
                      <span className="text-sm font-semibold text-[#F5F5FA]">{cat}</span>
                      <span className="text-xs text-slate-500 font-tabular">
                        {fileCount} {fileCount === 1 ? 'file' : 'files'}
                      </span>
                    </div>
                  )}
                </div>

                {!isEditing && (
                  <div className="flex items-center gap-2 shrink-0">
                    {isDeleting ? (
                      <div className="inline-flex items-center gap-2 text-xs">
                        <span className="text-slate-400">
                          {fileCount > 0 ? 'Reassign files & delete?' : 'Delete category?'}
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            onDeleteCategory(cat);
                            setDeletingName(null);
                          }}
                          className="px-2.5 py-1 font-semibold text-white bg-rose-600 hover:bg-rose-500 rounded-md cursor-pointer"
                        >
                          Confirm
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeletingName(null)}
                          className="px-2 py-1 text-slate-400 hover:text-white cursor-pointer"
                        >
                          Cancel
                        </button>
                      </div>
                    ) : (
                      <>
                        <button
                          type="button"
                          onClick={() => startRename(cat)}
                          aria-label={`Rename ${cat}`}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-300 hover:text-white bg-white/[0.04] border border-white/[0.08] hover:border-white/[0.16] rounded-lg transition-colors cursor-pointer"
                        >
                          <Edit3 className="w-3.5 h-3.5" aria-hidden="true" />
                          Rename
                        </button>
                        <button
                          type="button"
                          disabled={!canDelete}
                          onClick={() => setDeletingName(cat)}
                          aria-label={`Delete ${cat}`}
                          title={
                            canDelete
                              ? `Delete ${cat}`
                              : 'At least one category must remain'
                          }
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-400 hover:text-rose-400 bg-white/[0.04] border border-white/[0.08] hover:border-rose-500/35 rounded-lg transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                        >
                          <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                          Delete
                        </button>
                      </>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
