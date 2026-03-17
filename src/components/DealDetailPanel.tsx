import { useState, useEffect } from 'react';
import { X, Calendar, FileText, Plus, RotateCcw } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { Deal, Contact, Activity, PIPELINE_STAGES, PipelineStage } from '../types';

interface DealDetailPanelProps {
  deal: Deal;
  contacts: Contact[];
  onClose: () => void;
  onUpdate: (deal: Deal) => void;
  onStageChange: (dealId: string, newStage: PipelineStage) => void;
}

export default function DealDetailPanel({ deal, contacts, onClose, onUpdate, onStageChange }: DealDetailPanelProps) {
  const [editedDeal, setEditedDeal] = useState(deal);
  const [activities, setActivities] = useState<Activity[]>([]);
  const [newActivity, setNewActivity] = useState({
    type: 'Note' as const,
    summary: '',
    outcome: 'Neutral' as const,
  });
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    fetchActivities();
  }, [deal.id]);

  const fetchActivities = async () => {
    const { data } = await supabase
      .from('activities')
      .select('*')
      .eq('deal_id', deal.id)
      .order('date', { ascending: false });

    if (data) setActivities(data as Activity[]);
  };

  const handleSave = async () => {
    setIsSaving(true);
    try {
      const { data, error } = await supabase
        .from('deals')
        .update({
          company_name: editedDeal.company_name,
          contact_id: editedDeal.contact_id,
          deal_value: editedDeal.deal_value,
          retainer_value: editedDeal.retainer_value,
          services: editedDeal.services,
          proposal_status: editedDeal.proposal_status,
          contract_status: editedDeal.contract_status,
          next_action: editedDeal.next_action,
          next_follow_up_date: editedDeal.next_follow_up_date,
          notes: editedDeal.notes,
        })
        .eq('id', deal.id)
        .select('*, contact:contacts(*)')
        .single();

      if (error) throw error;
      if (data) {
        onUpdate(data as Deal);
      }
    } catch (error) {
      console.error('Error updating deal:', error);
    } finally {
      setIsSaving(false);
    }
  };

  const handleLogActivity = async () => {
    if (!newActivity.summary.trim()) return;

    try {
      const { error } = await supabase.from('activities').insert({
        deal_id: deal.id,
        contact_id: editedDeal.contact_id,
        type: newActivity.type,
        summary: newActivity.summary,
        outcome: newActivity.outcome,
      });

      if (error) throw error;

      setNewActivity({ type: 'Note', summary: '', outcome: 'Neutral' });
      fetchActivities();
    } catch (error) {
      console.error('Error logging activity:', error);
    }
  };

  const handleReengage = async () => {
    try {
      const today = new Date().toISOString();

      const { error: dealError } = await supabase
        .from('deals')
        .update({ archived: false, last_activity_at: today })
        .eq('id', deal.id);

      if (dealError) throw dealError;

      const { error: activityError } = await supabase.from('activities').insert({
        deal_id: deal.id,
        contact_id: editedDeal.contact_id,
        type: 'Note',
        summary: 'Re-engaged — returned to active pipeline',
        outcome: 'Neutral',
        date: today,
      });

      if (activityError) throw activityError;

      const { data } = await supabase
        .from('deals')
        .select('*, contact:contacts(*)')
        .eq('id', deal.id)
        .single();

      if (data) {
        onUpdate(data as Deal);
      }

      fetchActivities();
    } catch (error) {
      console.error('Error re-engaging deal:', error);
    }
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-GB', {
      day: 'numeric',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex justify-end z-50" onClick={onClose}>
      <div
        className="w-full max-w-2xl bg-navy-dark h-full overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sticky top-0 bg-navy border-b border-slate-700 p-6 flex justify-between items-center">
          <div>
            <h2 className="text-2xl font-bold text-white">{editedDeal.company_name}</h2>
            {deal.archived && (
              <span className="text-sm text-slate-400">Archived</span>
            )}
          </div>
          <button
            onClick={onClose}
            className="p-2 hover:bg-navy-light rounded-lg transition-colors text-slate-400 hover:text-white"
          >
            <X size={24} />
          </button>
        </div>

        <div className="p-6 space-y-6">
          {deal.archived && (
            <div className="bg-orange/10 border border-mint rounded-lg p-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-mint font-semibold mb-1">This deal is archived</h3>
                  <p className="text-sm text-slate-300">Re-engage to return it to the active pipeline</p>
                </div>
                <button
                  onClick={handleReengage}
                  className="flex items-center space-x-2 px-4 py-2 bg-mint text-[#111827] font-medium rounded-lg hover:bg-mint-dark transition-colors"
                >
                  <RotateCcw size={18} />
                  <span>Re-engage</span>
                </button>
              </div>
            </div>
          )}
          <div>
            <label className="block text-sm font-medium text-slate-300 mb-2">Pipeline Stage</label>
            <select
              value={editedDeal.pipeline_stage || ''}
              onChange={(e) => {
                const newStage = e.target.value as PipelineStage;
                setEditedDeal({ ...editedDeal, pipeline_stage: newStage });
                onStageChange(deal.id, newStage);
              }}
              className="w-full px-4 py-2 bg-navy border border-slate-700 rounded-lg text-white focus:outline-none focus:border-mint"
            >
              {PIPELINE_STAGES.map((stage) => (
                <option key={stage} value={stage}>
                  {stage}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-300 mb-2">Contact</label>
            <select
              value={editedDeal.contact_id || ''}
              onChange={(e) => setEditedDeal({ ...editedDeal, contact_id: e.target.value || null })}
              className="w-full px-4 py-2 bg-navy border border-slate-700 rounded-lg text-white focus:outline-none focus:border-mint"
            >
              <option value="">No contact</option>
              {contacts.map((contact) => (
                <option key={contact.id} value={contact.id}>
                  {contact.name} - {contact.company_name}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-300 mb-2">Deal Value (£)</label>
              <input
                type="number"
                value={editedDeal.deal_value || 0}
                onChange={(e) => setEditedDeal({ ...editedDeal, deal_value: Number(e.target.value) })}
                className="w-full px-4 py-2 bg-navy border border-slate-700 rounded-lg text-white focus:outline-none focus:border-mint"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-300 mb-2">Retainer Value (£/month)</label>
              <input
                type="number"
                value={editedDeal.retainer_value || 0}
                onChange={(e) => setEditedDeal({ ...editedDeal, retainer_value: Number(e.target.value) })}
                className="w-full px-4 py-2 bg-navy border border-slate-700 rounded-lg text-white focus:outline-none focus:border-mint"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-300 mb-2">Services (comma separated)</label>
            <input
              type="text"
              value={editedDeal.services?.join(', ') || ''}
              onChange={(e) =>
                setEditedDeal({
                  ...editedDeal,
                  services: e.target.value.split(',').map((s) => s.trim()).filter(Boolean),
                })
              }
              placeholder="e.g., AI Strategy, Implementation, Training"
              className="w-full px-4 py-2 bg-navy border border-slate-700 rounded-lg text-white focus:outline-none focus:border-mint"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-300 mb-2">Proposal Status</label>
              <input
                type="text"
                value={editedDeal.proposal_status || ''}
                onChange={(e) => setEditedDeal({ ...editedDeal, proposal_status: e.target.value })}
                className="w-full px-4 py-2 bg-navy border border-slate-700 rounded-lg text-white focus:outline-none focus:border-mint"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-300 mb-2">Contract Status</label>
              <input
                type="text"
                value={editedDeal.contract_status || ''}
                onChange={(e) => setEditedDeal({ ...editedDeal, contract_status: e.target.value })}
                className="w-full px-4 py-2 bg-navy border border-slate-700 rounded-lg text-white focus:outline-none focus:border-mint"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-300 mb-2">Next Action</label>
            <input
              type="text"
              value={editedDeal.next_action || ''}
              onChange={(e) => setEditedDeal({ ...editedDeal, next_action: e.target.value })}
              placeholder="e.g., Send proposal, Schedule discovery call"
              className="w-full px-4 py-2 bg-navy border border-slate-700 rounded-lg text-white focus:outline-none focus:border-mint"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-300 mb-2">Next Follow-up Date</label>
            <input
              type="date"
              value={editedDeal.next_follow_up_date || ''}
              onChange={(e) => setEditedDeal({ ...editedDeal, next_follow_up_date: e.target.value })}
              className="w-full px-4 py-2 bg-navy border border-slate-700 rounded-lg text-white focus:outline-none focus:border-mint"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-300 mb-2">Notes</label>
            <textarea
              value={editedDeal.notes || ''}
              onChange={(e) => setEditedDeal({ ...editedDeal, notes: e.target.value })}
              rows={4}
              className="w-full px-4 py-2 bg-navy border border-slate-700 rounded-lg text-white focus:outline-none focus:border-mint resize-none"
            />
          </div>

          <button
            onClick={handleSave}
            disabled={isSaving}
            className="w-full px-4 py-2 bg-mint text-[#111827] font-medium rounded-lg hover:bg-mint-dark transition-colors disabled:opacity-50"
          >
            {isSaving ? 'Saving...' : 'Save Changes'}
          </button>

          <div className="border-t border-slate-700 pt-6">
            <h3 className="text-lg font-semibold text-white mb-4">Quick Log Activity</h3>
            <div className="space-y-3">
              <div className="flex space-x-2">
                {['Call', 'Email', 'Meeting', 'WhatsApp', 'Note'].map((type) => (
                  <button
                    key={type}
                    onClick={() => setNewActivity({ ...newActivity, type: type as any })}
                    className={`px-3 py-1 rounded text-sm transition-colors ${
                      newActivity.type === type
                        ? 'bg-mint text-[#111827] font-medium'
                        : 'bg-navy border border-slate-700 text-slate-300 hover:border-mint'
                    }`}
                  >
                    {type}
                  </button>
                ))}
              </div>
              <textarea
                value={newActivity.summary}
                onChange={(e) => setNewActivity({ ...newActivity, summary: e.target.value })}
                placeholder="What happened?"
                rows={3}
                className="w-full px-4 py-2 bg-navy border border-slate-700 rounded-lg text-white focus:outline-none focus:border-mint resize-none"
              />
              <div className="flex items-center space-x-3">
                <span className="text-sm text-slate-400">Outcome:</span>
                {['Positive', 'Neutral', 'Negative'].map((outcome) => (
                  <button
                    key={outcome}
                    onClick={() => setNewActivity({ ...newActivity, outcome: outcome as any })}
                    className={`px-3 py-1 rounded text-sm transition-colors ${
                      newActivity.outcome === outcome
                        ? outcome === 'Positive'
                          ? 'bg-emerald-500 text-white'
                          : outcome === 'Negative'
                          ? 'bg-red-500 text-white'
                          : 'bg-slate-500 text-white'
                        : 'bg-navy border border-slate-700 text-slate-300 hover:border-mint'
                    }`}
                  >
                    {outcome}
                  </button>
                ))}
              </div>
              <button
                onClick={handleLogActivity}
                disabled={!newActivity.summary.trim()}
                className="flex items-center justify-center space-x-2 w-full px-4 py-2 bg-navy border border-mint text-mint rounded-lg hover:bg-mint hover:text-white transition-colors disabled:opacity-50"
              >
                <Plus size={20} />
                <span>Log Activity</span>
              </button>
            </div>
          </div>

          <div className="border-t border-slate-700 pt-6">
            <h3 className="text-lg font-semibold text-white mb-4">Activity History</h3>
            {activities.length === 0 ? (
              <p className="text-slate-400 text-sm">No activities logged yet</p>
            ) : (
              <div className="space-y-3">
                {activities.map((activity) => (
                  <div key={activity.id} className="bg-navy rounded-lg p-4 border border-slate-700">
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
                                ? 'bg-red-500/10 text-red-400'
                                : 'bg-slate-700 text-slate-300'
                            }`}
                          >
                            {activity.outcome}
                          </span>
                        )}
                      </div>
                      <span className="text-xs text-slate-500">{formatDate(activity.date)}</span>
                    </div>
                    <p className="text-sm text-slate-300">{activity.summary}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
