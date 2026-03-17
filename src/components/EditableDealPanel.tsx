import { useState, useEffect } from 'react';
import { X, Calendar, Check, Ban, Mail, Phone, Briefcase, ExternalLink, Trash2 } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { Deal, Activity, Note, PIPELINE_STAGES, PipelineStage, ASSIGNED_TO_OPTIONS, DEAL_SOURCE_OPTIONS } from '../types';
import CustomFieldsSection from './CustomFieldsSection';

interface EditableDealPanelProps {
  deal: Deal;
  contacts: any[];
  onClose: () => void;
  onUpdate: (deal: Deal) => void;
}

export default function EditableDealPanel({ deal, onClose, onUpdate }: EditableDealPanelProps) {
  const [editedDeal, setEditedDeal] = useState(deal);
  const [activities, setActivities] = useState<Activity[]>([]);
  const [notes, setNotes] = useState<Note[]>([]);
  const [newActivity, setNewActivity] = useState({
    type: 'Note' as const,
    summary: '',
    outcome: 'Neutral' as const,
  });
  const [newNote, setNewNote] = useState('');
  const [savingFields, setSavingFields] = useState<Set<string>>(new Set());
  const [savedFields, setSavedFields] = useState<Set<string>>(new Set());

  useEffect(() => {
    fetchActivities();
    fetchNotes();
  }, [deal.id]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  const fetchActivities = async () => {
    const { data } = await supabase
      .from('activities')
      .select('*')
      .eq('deal_id', deal.id)
      .order('date', { ascending: false });

    if (data) setActivities(data as Activity[]);
  };

  const fetchNotes = async () => {
    const { data } = await supabase
      .from('notes')
      .select('*')
      .eq('record_id', deal.id)
      .eq('record_type', 'deal')
      .order('created_at', { ascending: false });

    if (data) setNotes(data as Note[]);
  };

  const handleFieldUpdate = async (field: string, value: any) => {
    setSavingFields((prev) => new Set(prev).add(field));
    setSavedFields((prev) => {
      const s = new Set(prev);
      s.delete(field);
      return s;
    });

    const updates: any = { [field]: value };
    if (field === 'pipeline_stage') {
      updates.stage_changed_at = new Date().toISOString();
    }

    try {
      const { data, error } = await supabase
        .from('deals')
        .update(updates)
        .eq('id', deal.id)
        .select('*')
        .maybeSingle();

      if (error) throw error;
      if (data) {
        onUpdate(data as Deal);
        setEditedDeal(data as Deal);

        setSavingFields((prev) => {
          const s = new Set(prev);
          s.delete(field);
          return s;
        });
        setSavedFields((prev) => new Set(prev).add(field));

        setTimeout(() => {
          setSavedFields((prev) => {
            const s = new Set(prev);
            s.delete(field);
            return s;
          });
        }, 2000);
      }
    } catch (error) {
      console.error('Error updating deal:', error);
      setSavingFields((prev) => {
        const s = new Set(prev);
        s.delete(field);
        return s;
      });
    }
  };

  const handleLogActivity = async () => {
    if (!newActivity.summary.trim()) return;

    if (deal.do_not_contact) {
      if (!confirm('This deal is marked Do Not Contact. Are you sure you want to proceed?')) {
        return;
      }
    }

    try {
      const { error } = await supabase.from('activities').insert({
        deal_id: deal.id,
        contact_id: editedDeal.contact_id,
        type: newActivity.type,
        summary: newActivity.summary,
        outcome: newActivity.outcome,
        date: new Date().toISOString(),
      });

      if (error) throw error;

      await supabase
        .from('deals')
        .update({ last_activity_at: new Date().toISOString() })
        .eq('id', deal.id);

      setNewActivity({ type: 'Note', summary: '', outcome: 'Neutral' });
      fetchActivities();
    } catch (error) {
      console.error('Error logging activity:', error);
    }
  };

  const handleAddNote = async () => {
    const body = newNote.trim();
    if (!body) return;

    const tempNote: Note = {
      id: 'temp-' + Date.now(),
      record_id: deal.id,
      record_type: 'deal',
      body,
      created_at: new Date().toISOString(),
    };

    setNotes((prev) => [tempNote, ...prev]);
    setNewNote('');

    try {
      const { data, error } = await supabase
        .from('notes')
        .insert({ record_id: deal.id, record_type: 'deal', body })
        .select()
        .maybeSingle();

      if (error) throw error;

      if (data) {
        setNotes((prev) => prev.map((n) => (n.id === tempNote.id ? (data as Note) : n)));
      } else {
        fetchNotes();
      }
    } catch (error) {
      console.error('Error adding note:', error);
      setNotes((prev) => prev.filter((n) => n.id !== tempNote.id));
      setNewNote(body);
    }
  };

  const handleDeleteNote = async (noteId: string) => {
    if (!confirm('Delete this note? This cannot be undone.')) return;

    setNotes((prev) => prev.filter((n) => n.id !== noteId));

    try {
      const { error } = await supabase.from('notes').delete().eq('id', noteId);
      if (error) throw error;
    } catch (error) {
      console.error('Error deleting note:', error);
      fetchNotes();
    }
  };

  const handleDeleteActivity = async (activityId: string) => {
    if (!confirm('Delete this activity? This cannot be undone.')) return;

    try {
      const { error } = await supabase.from('activities').delete().eq('id', activityId);
      if (error) throw error;
      fetchActivities();
    } catch (error) {
      console.error('Error deleting activity:', error);
    }
  };

  const handleToggleDNC = async () => {
    await handleFieldUpdate('do_not_contact', !editedDeal.do_not_contact);
  };

  const formatNoteDate = (dateString: string) => {
    const date = new Date(dateString);
    const datePart = date.toLocaleDateString('en-GB', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    });
    const timePart = date.toLocaleTimeString('en-GB', {
      hour: '2-digit',
      minute: '2-digit',
    });
    return `${datePart}, ${timePart}`;
  };

  const formatActivityDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-GB', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    });
  };

  const FieldSaveIndicator = ({ field }: { field: string }) => {
    if (savingFields.has(field)) {
      return <span className="text-xs text-slate-400 ml-2">Saving...</span>;
    }
    if (savedFields.has(field)) {
      return (
        <span className="text-xs text-mint ml-2 flex items-center">
          <Check size={12} className="mr-1" />
          Saved
        </span>
      );
    }
    return null;
  };

  return (
    <div className="fixed inset-y-0 right-0 z-50 w-full max-w-2xl flex flex-col">
      <div className="bg-navy h-full overflow-y-auto border-l border-slate-700 shadow-2xl">
        <div className="sticky top-0 bg-navy border-b border-slate-700 p-6 flex justify-between items-start z-10">
          <div className="flex-1">
            <div className="flex items-center space-x-2">
              <input
                type="text"
                value={editedDeal.company_name}
                onChange={(e) => {
                  setEditedDeal({ ...editedDeal, company_name: e.target.value });
                }}
                onBlur={() => handleFieldUpdate('company_name', editedDeal.company_name)}
                className="text-2xl font-bold bg-transparent border-b border-transparent hover:border-slate-600 focus:border-mint outline-none text-white"
              />
              <FieldSaveIndicator field="company_name" />
            </div>
            {deal.do_not_contact && (
              <span className="inline-flex items-center space-x-1 text-xs px-2 py-1 bg-red-500/10 text-red-500 rounded mt-2">
                <Ban size={12} />
                <span>DNC</span>
              </span>
            )}
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-white ml-4 transition-colors">
            <X size={24} />
          </button>
        </div>

        <div className="p-6 space-y-8">
          <div className="space-y-4">
            <h3 className="text-lg font-semibold text-white border-b border-slate-700 pb-2">Deal Information</h3>

            <div>
              <label className="block text-sm text-slate-400 mb-2">
                Pipeline Stage
                <FieldSaveIndicator field="pipeline_stage" />
              </label>
              <select
                value={editedDeal.pipeline_stage}
                onChange={(e) => {
                  const value = e.target.value as PipelineStage;
                  setEditedDeal({ ...editedDeal, pipeline_stage: value });
                  handleFieldUpdate('pipeline_stage', value);
                }}
                className="w-full bg-navy-light border border-slate-700 rounded-lg px-4 py-2 text-white focus:border-mint focus:outline-none"
              >
                {PIPELINE_STAGES.map((stage) => (
                  <option key={stage} value={stage}>
                    {stage}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm text-slate-400 mb-2">
                  Deal Value
                  <FieldSaveIndicator field="deal_value" />
                </label>
                <div className="relative">
                  <span className="absolute left-3 top-2.5 text-slate-400 text-sm">£</span>
                  <input
                    type="number"
                    value={editedDeal.deal_value || ''}
                    onChange={(e) => {
                      setEditedDeal({ ...editedDeal, deal_value: parseFloat(e.target.value) || null });
                    }}
                    onBlur={() => handleFieldUpdate('deal_value', editedDeal.deal_value)}
                    className="w-full bg-navy-light border border-slate-700 rounded-lg pl-8 pr-4 py-2 text-white focus:border-mint focus:outline-none"
                    placeholder="0"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm text-slate-400 mb-2">
                  Retainer Value (£/mo)
                  <FieldSaveIndicator field="retainer_value" />
                </label>
                <div className="relative">
                  <span className="absolute left-3 top-2.5 text-slate-400 text-sm">£</span>
                  <input
                    type="number"
                    value={editedDeal.retainer_value || ''}
                    onChange={(e) => {
                      setEditedDeal({ ...editedDeal, retainer_value: parseFloat(e.target.value) || null });
                    }}
                    onBlur={() => handleFieldUpdate('retainer_value', editedDeal.retainer_value)}
                    className="w-full bg-navy-light border border-slate-700 rounded-lg pl-8 pr-4 py-2 text-white focus:border-mint focus:outline-none"
                    placeholder="0"
                  />
                </div>
              </div>
            </div>

            <div>
              <label className="block text-sm text-slate-400 mb-2">
                Services (comma-separated)
                <FieldSaveIndicator field="services" />
              </label>
              <input
                type="text"
                value={editedDeal.services?.join(', ') || ''}
                onChange={(e) => {
                  const services = e.target.value.split(',').map((s) => s.trim()).filter(Boolean);
                  setEditedDeal({ ...editedDeal, services });
                }}
                onBlur={() => handleFieldUpdate('services', editedDeal.services)}
                className="w-full bg-navy-light border border-slate-700 rounded-lg px-4 py-2 text-white focus:border-mint focus:outline-none"
                placeholder="SEO, PPC, Content"
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm text-slate-400 mb-2">
                  Proposal Status
                  <FieldSaveIndicator field="proposal_status" />
                </label>
                <input
                  type="text"
                  value={editedDeal.proposal_status || ''}
                  onChange={(e) => {
                    setEditedDeal({ ...editedDeal, proposal_status: e.target.value });
                  }}
                  onBlur={() => handleFieldUpdate('proposal_status', editedDeal.proposal_status)}
                  className="w-full bg-navy-light border border-slate-700 rounded-lg px-4 py-2 text-white focus:border-mint focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-sm text-slate-400 mb-2">
                  Contract Status
                  <FieldSaveIndicator field="contract_status" />
                </label>
                <input
                  type="text"
                  value={editedDeal.contract_status || ''}
                  onChange={(e) => {
                    setEditedDeal({ ...editedDeal, contract_status: e.target.value });
                  }}
                  onBlur={() => handleFieldUpdate('contract_status', editedDeal.contract_status)}
                  className="w-full bg-navy-light border border-slate-700 rounded-lg px-4 py-2 text-white focus:border-mint focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block text-sm text-slate-400 mb-2">
                Next Action
                <FieldSaveIndicator field="next_action" />
              </label>
              <input
                type="text"
                value={editedDeal.next_action || ''}
                onChange={(e) => {
                  setEditedDeal({ ...editedDeal, next_action: e.target.value });
                }}
                onBlur={() => handleFieldUpdate('next_action', editedDeal.next_action)}
                className="w-full bg-navy-light border border-slate-700 rounded-lg px-4 py-2 text-white focus:border-mint focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-sm text-slate-400 mb-2">
                Next Follow-up Date
                <FieldSaveIndicator field="next_follow_up_date" />
              </label>
              <div className="relative">
                <Calendar size={18} className="absolute left-3 top-2.5 text-slate-400" />
                <input
                  type="date"
                  value={editedDeal.next_follow_up_date || ''}
                  onChange={(e) => {
                    setEditedDeal({ ...editedDeal, next_follow_up_date: e.target.value });
                    handleFieldUpdate('next_follow_up_date', e.target.value);
                  }}
                  className="w-full bg-navy-light border border-slate-700 rounded-lg pl-10 pr-4 py-2 text-white focus:border-mint focus:outline-none"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm text-slate-400 mb-2">
                  Assigned To
                  <FieldSaveIndicator field="assigned_to" />
                </label>
                <select
                  value={editedDeal.assigned_to || ''}
                  onChange={(e) => {
                    setEditedDeal({ ...editedDeal, assigned_to: e.target.value });
                    handleFieldUpdate('assigned_to', e.target.value);
                  }}
                  className="w-full bg-navy-light border border-slate-700 rounded-lg px-4 py-2 text-white focus:border-mint focus:outline-none"
                >
                  <option value="">Not assigned</option>
                  {ASSIGNED_TO_OPTIONS.map((option) => (
                    <option key={option} value={option}>
                      {option}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm text-slate-400 mb-2">
                  Deal Source
                  <FieldSaveIndicator field="deal_source" />
                </label>
                <select
                  value={editedDeal.deal_source || ''}
                  onChange={(e) => {
                    setEditedDeal({ ...editedDeal, deal_source: e.target.value });
                    handleFieldUpdate('deal_source', e.target.value);
                  }}
                  className="w-full bg-navy-light border border-slate-700 rounded-lg px-4 py-2 text-white focus:border-mint focus:outline-none"
                >
                  <option value="">Not specified</option>
                  {DEAL_SOURCE_OPTIONS.map((option) => (
                    <option key={option} value={option}>
                      {option}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <div className="flex justify-between items-center mb-2">
                <label className="block text-sm text-slate-400">Do Not Contact</label>
                <button
                  onClick={handleToggleDNC}
                  className={`px-3 py-1 rounded text-sm font-medium transition-colors ${
                    editedDeal.do_not_contact
                      ? 'bg-red-500/10 text-red-500 hover:bg-red-500/20'
                      : 'bg-slate-700 text-slate-300 hover:bg-slate-600'
                  }`}
                >
                  {editedDeal.do_not_contact ? 'Remove DNC' : 'Mark as DNC'}
                </button>
              </div>
            </div>
          </div>

          <div className="space-y-4 border-t border-slate-700 pt-6">
            <h3 className="text-lg font-semibold text-white border-b border-slate-700 pb-2">Primary Contact</h3>

            <div>
              <label className="block text-sm text-slate-400 mb-2">
                Contact Name
                <FieldSaveIndicator field="contact_name" />
              </label>
              <input
                type="text"
                value={editedDeal.contact_name || ''}
                onChange={(e) => {
                  setEditedDeal({ ...editedDeal, contact_name: e.target.value });
                }}
                onBlur={() => handleFieldUpdate('contact_name', editedDeal.contact_name)}
                className="w-full bg-navy-light border border-slate-700 rounded-lg px-4 py-2 text-white focus:border-mint focus:outline-none"
                placeholder="Full name"
              />
            </div>

            <div>
              <label className="block text-sm text-slate-400 mb-2">
                Job Title
                <FieldSaveIndicator field="contact_job_title" />
              </label>
              <input
                type="text"
                value={editedDeal.contact_job_title || ''}
                onChange={(e) => {
                  setEditedDeal({ ...editedDeal, contact_job_title: e.target.value });
                }}
                onBlur={() => handleFieldUpdate('contact_job_title', editedDeal.contact_job_title)}
                className="w-full bg-navy-light border border-slate-700 rounded-lg px-4 py-2 text-white focus:border-mint focus:outline-none"
                placeholder="e.g. Marketing Director"
              />
            </div>

            <div>
              <label className="block text-sm text-slate-400 mb-2">
                Email
                <FieldSaveIndicator field="contact_email" />
              </label>
              <div className="relative">
                <Mail size={18} className="absolute left-3 top-2.5 text-slate-400" />
                <input
                  type="email"
                  value={editedDeal.contact_email || ''}
                  onChange={(e) => {
                    setEditedDeal({ ...editedDeal, contact_email: e.target.value });
                  }}
                  onBlur={() => handleFieldUpdate('contact_email', editedDeal.contact_email)}
                  className="w-full bg-navy-light border border-slate-700 rounded-lg pl-10 pr-4 py-2 text-white focus:border-mint focus:outline-none"
                  placeholder="email@company.com"
                />
              </div>
            </div>

            <div>
              <label className="block text-sm text-slate-400 mb-2">
                Phone/WhatsApp
                <FieldSaveIndicator field="contact_phone" />
              </label>
              <div className="relative">
                <Phone size={18} className="absolute left-3 top-2.5 text-slate-400" />
                <input
                  type="tel"
                  value={editedDeal.contact_phone || ''}
                  onChange={(e) => {
                    setEditedDeal({ ...editedDeal, contact_phone: e.target.value });
                  }}
                  onBlur={() => handleFieldUpdate('contact_phone', editedDeal.contact_phone)}
                  className="w-full bg-navy-light border border-slate-700 rounded-lg pl-10 pr-4 py-2 text-white focus:border-mint focus:outline-none"
                  placeholder="+44 123 456 7890"
                />
              </div>
            </div>

            <div>
              <label className="block text-sm text-slate-400 mb-2">
                LinkedIn URL
                <FieldSaveIndicator field="contact_linkedin" />
              </label>
              <div className="relative">
                <Briefcase size={18} className="absolute left-3 top-2.5 text-slate-400" />
                <input
                  type="url"
                  value={editedDeal.contact_linkedin || ''}
                  onChange={(e) => {
                    setEditedDeal({ ...editedDeal, contact_linkedin: e.target.value });
                  }}
                  onBlur={() => handleFieldUpdate('contact_linkedin', editedDeal.contact_linkedin)}
                  className="w-full bg-navy-light border border-slate-700 rounded-lg pl-10 pr-4 py-2 text-white focus:border-mint focus:outline-none"
                  placeholder="linkedin.com/in/name"
                />
              </div>
            </div>

            <div>
              <label className="block text-sm text-slate-400 mb-2">
                Company Website
                <FieldSaveIndicator field="company_website" />
              </label>
              <div className="relative">
                <ExternalLink size={18} className="absolute left-3 top-2.5 text-slate-400" />
                <input
                  type="url"
                  value={editedDeal.company_website || ''}
                  onChange={(e) => {
                    setEditedDeal({ ...editedDeal, company_website: e.target.value });
                  }}
                  onBlur={() => handleFieldUpdate('company_website', editedDeal.company_website)}
                  className="w-full bg-navy-light border border-slate-700 rounded-lg pl-10 pr-4 py-2 text-white focus:border-mint focus:outline-none"
                  placeholder="https://company.com"
                />
              </div>
            </div>
          </div>

          <div className="space-y-4 border-t border-slate-700 pt-6">
            <h3 className="text-lg font-semibold text-white border-b border-slate-700 pb-2">Notes</h3>

            <div className="space-y-2 mb-4">
              <textarea
                value={newNote}
                onChange={(e) => setNewNote(e.target.value)}
                placeholder="Add a new note..."
                className="w-full bg-navy-light border border-slate-700 rounded-lg px-4 py-2 text-white focus:border-mint focus:outline-none min-h-[80px] resize-none"
              />
              <button
                onClick={handleAddNote}
                disabled={!newNote.trim()}
                className="px-4 py-2 bg-mint text-[#111827] rounded-lg hover:bg-mint-dark transition-colors font-medium disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Add Note
              </button>
            </div>

            <div className="space-y-3">
              {notes.length === 0 ? (
                <p className="text-slate-400 text-sm">No notes yet</p>
              ) : (
                notes.map((note) => (
                  <div key={note.id} className="bg-navy-light rounded-lg p-3 border border-slate-700">
                    <p className="text-sm text-slate-200 mb-2 whitespace-pre-wrap">{note.body}</p>
                    <div className="flex justify-between items-center">
                      <span className="text-xs text-slate-500">{formatNoteDate(note.created_at)}</span>
                      <button
                        onClick={() => handleDeleteNote(note.id)}
                        className="text-slate-500 hover:text-red-500 transition-colors"
                        title="Delete note"
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          <div className="space-y-4 border-t border-slate-700 pt-6">
            <h3 className="text-lg font-semibold text-white border-b border-slate-700 pb-2">Activity Log</h3>
            <div className="space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <select
                  value={newActivity.type}
                  onChange={(e) => setNewActivity({ ...newActivity, type: e.target.value as any })}
                  className="bg-navy-light border border-slate-700 rounded-lg px-4 py-2 text-white focus:border-mint focus:outline-none"
                >
                  <option value="Call">Call</option>
                  <option value="Email">Email</option>
                  <option value="Meeting">Meeting</option>
                  <option value="WhatsApp">WhatsApp</option>
                  <option value="Note">Note</option>
                </select>
                <select
                  value={newActivity.outcome}
                  onChange={(e) => setNewActivity({ ...newActivity, outcome: e.target.value as any })}
                  className="bg-navy-light border border-slate-700 rounded-lg px-4 py-2 text-white focus:border-mint focus:outline-none"
                >
                  <option value="Positive">Positive</option>
                  <option value="Neutral">Neutral</option>
                  <option value="Negative">Negative</option>
                </select>
              </div>
              <textarea
                value={newActivity.summary}
                onChange={(e) => setNewActivity({ ...newActivity, summary: e.target.value })}
                placeholder="Activity summary..."
                className="w-full bg-navy-light border border-slate-700 rounded-lg px-4 py-2 text-white focus:border-mint focus:outline-none min-h-[80px] resize-none"
              />
              <button
                onClick={handleLogActivity}
                disabled={!newActivity.summary.trim()}
                className="px-4 py-2 bg-mint text-[#111827] rounded-lg hover:bg-mint-dark transition-colors font-medium disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Log Activity
              </button>
            </div>

            <div className="space-y-3 mt-6">
              {activities.length === 0 ? (
                <p className="text-slate-400 text-sm">No activities logged yet</p>
              ) : (
                activities.map((activity) => (
                  <div key={activity.id} className="bg-navy-light rounded-lg p-4 border border-slate-700">
                    <div className="flex justify-between items-start mb-2">
                      <div className="flex items-center space-x-2">
                        <span className="text-xs px-2 py-1 bg-slate-700 text-slate-300 rounded">
                          {activity.type}
                        </span>
                        {activity.outcome && (
                          <span
                            className={`text-xs px-2 py-1 rounded ${
                              activity.outcome === 'Positive'
                                ? 'bg-emerald-500/10 text-emerald-400'
                                : activity.outcome === 'Negative'
                                ? 'bg-red-500/10 text-red-500'
                                : 'bg-slate-700 text-slate-300'
                            }`}
                          >
                            {activity.outcome}
                          </span>
                        )}
                      </div>
                      <div className="flex items-center space-x-2">
                        <span className="text-xs text-slate-500">
                          {formatActivityDate(activity.date)}
                        </span>
                        <button
                          onClick={() => handleDeleteActivity(activity.id)}
                          className="text-slate-500 hover:text-red-500 transition-colors"
                          title="Delete activity"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </div>
                    <p className="text-sm text-slate-300">{activity.summary}</p>
                  </div>
                ))
              )}
            </div>
          </div>

          <CustomFieldsSection dealId={deal.id} />
        </div>
      </div>
    </div>
  );
}
