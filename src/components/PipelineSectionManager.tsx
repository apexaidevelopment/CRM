import { useState } from 'react';
import { X, Plus, Trash2, GripVertical, CreditCard as Edit2, Check } from 'lucide-react';
import { PipelineSection, PipelineStageData } from '../types';
import { supabase } from '../lib/supabase';

interface Props {
  sections: PipelineSection[];
  onClose: () => void;
  onSave: () => void;
}

const SECTION_COLORS = [
  '#10b981', '#3b82f6', '#f59e0b', '#ef4444', '#8b5cf6',
  '#ec4899', '#06b6d4', '#f97316', '#84cc16', '#6366f1',
];

export default function PipelineSectionManager({ sections, onClose, onSave }: Props) {
  const [editingSectionId, setEditingSectionId] = useState<string | null>(null);
  const [editingName, setEditingName] = useState('');
  const [newSectionName, setNewSectionName] = useState('');
  const [newSectionColor, setNewSectionColor] = useState(SECTION_COLORS[1]);
  const [addingSection, setAddingSection] = useState(false);
  const [newStageName, setNewStageName] = useState('');
  const [addingStageForSection, setAddingStageForSection] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const handleRenameStart = (section: PipelineSection) => {
    setEditingSectionId(section.id);
    setEditingName(section.name);
  };

  const handleRenameConfirm = async (sectionId: string) => {
    if (!editingName.trim()) return;
    setSaving(true);
    await supabase
      .from('pipeline_sections')
      .update({ name: editingName.trim() })
      .eq('id', sectionId);
    setEditingSectionId(null);
    setSaving(false);
    onSave();
  };

  const handleAddSection = async () => {
    if (!newSectionName.trim()) return;
    setSaving(true);
    const maxPos = sections.reduce((m, s) => Math.max(m, s.position), -1);
    await supabase.from('pipeline_sections').insert({
      name: newSectionName.trim(),
      color: newSectionColor,
      position: maxPos + 1,
    });
    setNewSectionName('');
    setNewSectionColor(SECTION_COLORS[1]);
    setAddingSection(false);
    setSaving(false);
    onSave();
  };

  const handleDeleteSection = async (sectionId: string) => {
    const section = sections.find((s) => s.id === sectionId);
    const stageCount = section?.stages?.length ?? 0;
    const msg = stageCount > 0
      ? `Delete "${section?.name}"? Its ${stageCount} stage(s) will become unassigned.`
      : `Delete "${section?.name}"?`;
    if (!confirm(msg)) return;
    setDeletingId(sectionId);
    await supabase.from('pipeline_sections').delete().eq('id', sectionId);
    setDeletingId(null);
    onSave();
  };

  const handleAddStage = async (sectionId: string) => {
    if (!newStageName.trim()) return;
    setSaving(true);
    const section = sections.find((s) => s.id === sectionId);
    const maxPos = (section?.stages ?? []).reduce((m, s) => Math.max(m, s.position), -1);
    await supabase.from('pipeline_stages').insert({
      name: newStageName.trim(),
      position: maxPos + 1,
      section_id: sectionId,
    });
    setNewStageName('');
    setAddingStageForSection(null);
    setSaving(false);
    onSave();
  };

  const handleDeleteStage = async (stageId: string) => {
    if (!confirm('Delete this stage? Deals in this stage will not be deleted.')) return;
    await supabase.from('pipeline_stages').delete().eq('id', stageId);
    onSave();
  };

  const handleColorChange = async (sectionId: string, color: string) => {
    await supabase.from('pipeline_sections').update({ color }).eq('id', sectionId);
    onSave();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm">
      <div className="bg-[#111827] border border-slate-700 rounded-xl shadow-2xl w-full max-w-2xl max-h-[90vh] flex flex-col">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-700">
          <h2 className="text-lg font-semibold text-white">Manage Pipeline Sections</h2>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-700 transition-colors"
          >
            <X size={18} />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-4 space-y-4">
          {sections.map((section) => (
            <div
              key={section.id}
              className="bg-slate-800/50 rounded-xl border border-slate-700 overflow-hidden"
            >
              <div
                className="flex items-center gap-3 px-4 py-3 border-b border-slate-700/60"
                style={{ borderLeftColor: section.color, borderLeftWidth: 3 }}
              >
                <GripVertical size={14} className="text-slate-500 flex-shrink-0" />

                {editingSectionId === section.id ? (
                  <div className="flex-1 flex items-center gap-2">
                    <input
                      autoFocus
                      value={editingName}
                      onChange={(e) => setEditingName(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') handleRenameConfirm(section.id);
                        if (e.key === 'Escape') setEditingSectionId(null);
                      }}
                      className="flex-1 bg-slate-700 border border-slate-600 rounded px-2 py-1 text-sm text-white focus:outline-none focus:border-[#10b981]"
                    />
                    <button
                      onClick={() => handleRenameConfirm(section.id)}
                      disabled={saving}
                      className="p-1 rounded text-[#10b981] hover:bg-[#10b981]/20 transition-colors"
                    >
                      <Check size={14} />
                    </button>
                  </div>
                ) : (
                  <span className="flex-1 font-semibold text-white text-sm">{section.name}</span>
                )}

                <div className="flex items-center gap-1.5">
                  {SECTION_COLORS.map((c) => (
                    <button
                      key={c}
                      onClick={() => handleColorChange(section.id, c)}
                      className={`w-4 h-4 rounded-full border-2 transition-transform hover:scale-110 ${
                        section.color === c ? 'border-white scale-110' : 'border-transparent'
                      }`}
                      style={{ backgroundColor: c }}
                    />
                  ))}
                </div>

                <button
                  onClick={() => handleRenameStart(section)}
                  className="p-1.5 text-slate-400 hover:text-white hover:bg-slate-700 rounded transition-colors"
                >
                  <Edit2 size={13} />
                </button>
                <button
                  onClick={() => handleDeleteSection(section.id)}
                  disabled={deletingId === section.id}
                  className="p-1.5 text-slate-500 hover:text-red-400 hover:bg-red-400/10 rounded transition-colors"
                >
                  <Trash2 size={13} />
                </button>
              </div>

              <div className="px-4 py-2 space-y-1">
                {(section.stages ?? []).length === 0 && (
                  <p className="text-xs text-slate-500 py-1">No stages yet</p>
                )}
                {(section.stages ?? [])
                  .sort((a, b) => a.position - b.position)
                  .map((stage) => (
                    <div key={stage.id} className="flex items-center gap-2 py-1">
                      <GripVertical size={12} className="text-slate-600 flex-shrink-0" />
                      <span className="flex-1 text-sm text-slate-300">{stage.name}</span>
                      <button
                        onClick={() => handleDeleteStage(stage.id)}
                        className="p-1 text-slate-600 hover:text-red-400 hover:bg-red-400/10 rounded transition-colors"
                      >
                        <Trash2 size={11} />
                      </button>
                    </div>
                  ))}

                {addingStageForSection === section.id ? (
                  <div className="flex items-center gap-2 pt-1">
                    <input
                      autoFocus
                      value={newStageName}
                      onChange={(e) => setNewStageName(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') handleAddStage(section.id);
                        if (e.key === 'Escape') setAddingStageForSection(null);
                      }}
                      placeholder="Stage name..."
                      className="flex-1 bg-slate-700 border border-slate-600 rounded px-2 py-1 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-[#10b981]"
                    />
                    <button
                      onClick={() => handleAddStage(section.id)}
                      disabled={saving}
                      className="px-3 py-1 bg-[#10b981] text-[#111827] text-xs font-semibold rounded hover:bg-[#0ea472] transition-colors"
                    >
                      Add
                    </button>
                    <button
                      onClick={() => { setAddingStageForSection(null); setNewStageName(''); }}
                      className="px-2 py-1 text-xs text-slate-400 hover:text-white transition-colors"
                    >
                      Cancel
                    </button>
                  </div>
                ) : (
                  <button
                    onClick={() => {
                      setAddingStageForSection(section.id);
                      setNewStageName('');
                    }}
                    className="flex items-center gap-1.5 text-xs text-slate-500 hover:text-[#10b981] transition-colors py-1"
                  >
                    <Plus size={12} />
                    Add stage
                  </button>
                )}
              </div>
            </div>
          ))}

          {addingSection ? (
            <div className="bg-slate-800/50 rounded-xl border border-dashed border-slate-600 px-4 py-4 space-y-3">
              <p className="text-sm font-medium text-white">New Section</p>
              <input
                autoFocus
                value={newSectionName}
                onChange={(e) => setNewSectionName(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') handleAddSection();
                  if (e.key === 'Escape') setAddingSection(false);
                }}
                placeholder="Section name (e.g. Partnerships)"
                className="w-full bg-slate-700 border border-slate-600 rounded-lg px-3 py-2 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-[#10b981]"
              />
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-xs text-slate-400">Color:</span>
                {SECTION_COLORS.map((c) => (
                  <button
                    key={c}
                    onClick={() => setNewSectionColor(c)}
                    className={`w-5 h-5 rounded-full border-2 transition-transform hover:scale-110 ${
                      newSectionColor === c ? 'border-white scale-110' : 'border-transparent'
                    }`}
                    style={{ backgroundColor: c }}
                  />
                ))}
              </div>
              <div className="flex gap-2">
                <button
                  onClick={handleAddSection}
                  disabled={saving || !newSectionName.trim()}
                  className="px-4 py-1.5 bg-[#10b981] text-[#111827] text-sm font-semibold rounded-lg hover:bg-[#0ea472] transition-colors disabled:opacity-50"
                >
                  Create Section
                </button>
                <button
                  onClick={() => { setAddingSection(false); setNewSectionName(''); }}
                  className="px-4 py-1.5 text-sm text-slate-400 hover:text-white transition-colors"
                >
                  Cancel
                </button>
              </div>
            </div>
          ) : (
            <button
              onClick={() => setAddingSection(true)}
              className="w-full flex items-center justify-center gap-2 py-3 border border-dashed border-slate-600 rounded-xl text-sm text-slate-400 hover:text-white hover:border-slate-500 transition-colors"
            >
              <Plus size={16} />
              Add New Section
            </button>
          )}
        </div>

        <div className="px-6 py-4 border-t border-slate-700 flex justify-end">
          <button
            onClick={onClose}
            className="px-5 py-2 bg-[#10b981] text-[#111827] font-semibold rounded-lg hover:bg-[#0ea472] transition-colors text-sm"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
}
