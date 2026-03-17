import { useState } from 'react';
import { X } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { Deal, Contact, ACTIVITY_TYPES, ActivityType, OUTCOMES } from '../types';

type OutcomeType = 'Positive' | 'Neutral' | 'Negative';

interface NewActivityModalProps {
  deals: Deal[];
  contacts: Contact[];
  onClose: () => void;
  onSuccess: () => void;
}

export default function NewActivityModal({ deals, onClose, onSuccess }: NewActivityModalProps) {
  const [formData, setFormData] = useState<{
    deal_id: string;
    type: ActivityType;
    date: string;
    summary: string;
    outcome: OutcomeType;
  }>({
    deal_id: '',
    type: 'Note',
    date: new Date().toISOString().split('T')[0],
    summary: '',
    outcome: 'Neutral',
  });
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.summary.trim()) return;

    setIsSubmitting(true);
    try {
      const { error } = await supabase.from('activities').insert({
        deal_id: formData.deal_id || null,
        contact_id: null,
        type: formData.type,
        date: formData.date,
        summary: formData.summary,
        outcome: formData.outcome,
      });

      if (error) throw error;

      onSuccess();
      onClose();
    } catch (error) {
      console.error('Error creating activity:', error);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4" onClick={onClose}>
      <div
        className="bg-navy rounded-lg border border-slate-700 w-full max-w-2xl max-h-[90vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sticky top-0 bg-navy border-b border-slate-700 p-6 flex justify-between items-center">
          <h2 className="text-2xl font-bold text-white">Log Activity</h2>
          <button
            onClick={onClose}
            className="p-2 hover:bg-navy-light rounded-lg transition-colors text-slate-400 hover:text-white"
          >
            <X size={24} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div>
            <label className="block text-sm font-medium text-slate-300 mb-2">Activity Type</label>
            <div className="flex space-x-2">
              {ACTIVITY_TYPES.map((type) => (
                <button
                  key={type}
                  type="button"
                  onClick={() => setFormData({ ...formData, type })}
                  className={`px-4 py-2 rounded text-sm transition-colors ${
                    formData.type === type
                      ? 'bg-mint text-[#111827] font-medium'
                      : 'bg-navy-dark border border-slate-700 text-slate-300 hover:border-mint'
                  }`}
                >
                  {type}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-300 mb-2">Deal (optional)</label>
            <select
              value={formData.deal_id}
              onChange={(e) => setFormData({ ...formData, deal_id: e.target.value })}
              className="w-full px-4 py-2 bg-navy-dark border border-slate-700 rounded-lg text-white focus:outline-none focus:border-mint"
            >
              <option value="">No deal</option>
              {deals.map((deal) => (
                <option key={deal.id} value={deal.id}>
                  {deal.company_name} - {deal.pipeline_stage}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-300 mb-2">Date</label>
            <input
              type="date"
              value={formData.date}
              onChange={(e) => setFormData({ ...formData, date: e.target.value })}
              className="w-full px-4 py-2 bg-navy-dark border border-slate-700 rounded-lg text-white focus:outline-none focus:border-mint"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-300 mb-2">
              Summary <span className="text-mint">*</span>
            </label>
            <textarea
              value={formData.summary}
              onChange={(e) => setFormData({ ...formData, summary: e.target.value })}
              rows={4}
              required
              placeholder="What happened during this activity?"
              className="w-full px-4 py-2 bg-navy-dark border border-slate-700 rounded-lg text-white focus:outline-none focus:border-mint resize-none"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-300 mb-2">Outcome</label>
            <div className="flex space-x-2">
              {OUTCOMES.map((outcome) => (
                <button
                  key={outcome}
                  type="button"
                  onClick={() => setFormData({ ...formData, outcome: outcome as OutcomeType })}
                  className={`px-4 py-2 rounded text-sm transition-colors ${
                    formData.outcome === outcome
                      ? outcome === 'Positive'
                        ? 'bg-emerald-500 text-white'
                        : outcome === 'Negative'
                        ? 'bg-red-500 text-white'
                        : 'bg-slate-500 text-white'
                      : 'bg-navy-dark border border-slate-700 text-slate-300 hover:border-mint'
                  }`}
                >
                  {outcome}
                </button>
              ))}
            </div>
          </div>

          <div className="flex space-x-3 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 px-4 py-2 bg-navy-dark border border-slate-700 text-slate-300 rounded-lg hover:bg-navy-light transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting || !formData.summary.trim()}
              className="flex-1 px-4 py-2 bg-mint text-[#111827] font-medium rounded-lg hover:bg-mint-dark transition-colors disabled:opacity-50"
            >
              {isSubmitting ? 'Logging...' : 'Log Activity'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
