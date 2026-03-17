import { useState, useEffect } from 'react';
import { X } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { Contact, PIPELINE_STAGES } from '../types';

interface Pipeline {
  id: string;
  name: string;
}

interface NewDealModalProps {
  contacts: Contact[];
  onClose: () => void;
  onSuccess: () => void;
}

export default function NewDealModal({ contacts, onClose, onSuccess }: NewDealModalProps) {
  const [pipelines, setPipelines] = useState<Pipeline[]>([]);
  const [formData, setFormData] = useState({
    company_name: '',
    pipeline_id: '',
    pipeline_stage: 'New Lead',
    deal_value: 0,
    retainer_value: 0,
    services: '',
    next_action: '',
    next_follow_up_date: '',
    notes: '',
  });
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    supabase.from('pipelines').select('id, name').then(({ data }) => {
      if (data && data.length > 0) {
        setPipelines(data);
        setFormData((prev) => ({ ...prev, pipeline_id: data[0].id }));
      }
    });
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.company_name.trim()) return;
    if (pipelines.length > 0 && !formData.pipeline_id) return;

    setIsSubmitting(true);
    try {
      const { error } = await supabase.from('deals').insert({
        company_name: formData.company_name,
        pipeline_id: formData.pipeline_id || null,
        pipeline_stage: formData.pipeline_stage,
        deal_value: formData.deal_value,
        retainer_value: formData.retainer_value,
        services: formData.services.split(',').map((s) => s.trim()).filter(Boolean),
        next_action: formData.next_action,
        next_follow_up_date: formData.next_follow_up_date || null,
        notes: formData.notes,
      });

      if (error) throw error;

      onSuccess();
      onClose();
    } catch (error) {
      console.error('Error creating deal:', error);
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
          <h2 className="text-2xl font-bold text-white">Add New Deal</h2>
          <button
            onClick={onClose}
            className="p-2 hover:bg-navy-light rounded-lg transition-colors text-slate-400 hover:text-white"
          >
            <X size={24} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {pipelines.length > 0 && (
            <div>
              <label className="block text-sm font-medium text-slate-300 mb-2">
                Pipeline <span className="text-mint">*</span>
              </label>
              <select
                value={formData.pipeline_id}
                onChange={(e) => setFormData({ ...formData, pipeline_id: e.target.value })}
                required
                className="w-full px-4 py-2 bg-navy-dark border border-slate-700 rounded-lg text-white focus:outline-none focus:border-mint"
              >
                {pipelines.map((pipeline) => (
                  <option key={pipeline.id} value={pipeline.id}>
                    {pipeline.name}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div>
            <label className="block text-sm font-medium text-slate-300 mb-2">
              Company Name <span className="text-mint">*</span>
            </label>
            <input
              type="text"
              value={formData.company_name}
              onChange={(e) => setFormData({ ...formData, company_name: e.target.value })}
              required
              className="w-full px-4 py-2 bg-navy-dark border border-slate-700 rounded-lg text-white focus:outline-none focus:border-mint"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-300 mb-2">Pipeline Stage</label>
            <select
              value={formData.pipeline_stage}
              onChange={(e) => setFormData({ ...formData, pipeline_stage: e.target.value })}
              className="w-full px-4 py-2 bg-navy-dark border border-slate-700 rounded-lg text-white focus:outline-none focus:border-mint"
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
              <label className="block text-sm font-medium text-slate-300 mb-2">Deal Value (£)</label>
              <input
                type="number"
                value={formData.deal_value}
                onChange={(e) => setFormData({ ...formData, deal_value: Number(e.target.value) })}
                className="w-full px-4 py-2 bg-navy-dark border border-slate-700 rounded-lg text-white focus:outline-none focus:border-mint"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-300 mb-2">Retainer Value (£/month)</label>
              <input
                type="number"
                value={formData.retainer_value}
                onChange={(e) => setFormData({ ...formData, retainer_value: Number(e.target.value) })}
                className="w-full px-4 py-2 bg-navy-dark border border-slate-700 rounded-lg text-white focus:outline-none focus:border-mint"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-300 mb-2">Services (comma separated)</label>
            <input
              type="text"
              value={formData.services}
              onChange={(e) => setFormData({ ...formData, services: e.target.value })}
              placeholder="e.g., AI Strategy, Implementation, Training"
              className="w-full px-4 py-2 bg-navy-dark border border-slate-700 rounded-lg text-white focus:outline-none focus:border-mint"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-300 mb-2">Next Action</label>
            <input
              type="text"
              value={formData.next_action}
              onChange={(e) => setFormData({ ...formData, next_action: e.target.value })}
              placeholder="e.g., Send proposal, Schedule discovery call"
              className="w-full px-4 py-2 bg-navy-dark border border-slate-700 rounded-lg text-white focus:outline-none focus:border-mint"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-300 mb-2">Next Follow-up Date</label>
            <input
              type="date"
              value={formData.next_follow_up_date}
              onChange={(e) => setFormData({ ...formData, next_follow_up_date: e.target.value })}
              className="w-full px-4 py-2 bg-navy-dark border border-slate-700 rounded-lg text-white focus:outline-none focus:border-mint"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-300 mb-2">Notes</label>
            <textarea
              value={formData.notes}
              onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
              rows={4}
              className="w-full px-4 py-2 bg-navy-dark border border-slate-700 rounded-lg text-white focus:outline-none focus:border-mint resize-none"
            />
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
              disabled={isSubmitting || !formData.company_name.trim() || (pipelines.length > 0 && !formData.pipeline_id)}
              className="flex-1 px-4 py-2 bg-mint text-[#111827] font-medium rounded-lg hover:bg-mint-dark transition-colors disabled:opacity-50"
            >
              {isSubmitting ? 'Creating...' : 'Create Deal'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
