import { useState } from 'react';
import { X } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { LEAD_SCORES } from '../types';

interface NewContactModalProps {
  onClose: () => void;
  onSuccess: () => void;
}

export default function NewContactModal({ onClose, onSuccess }: NewContactModalProps) {
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    job_title: '',
    company_name: '',
    linkedin_url: '',
    lead_source: '',
    lead_score: 'Warm',
    notes: '',
  });
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name.trim()) return;

    setIsSubmitting(true);
    try {
      const { error } = await supabase.from('contacts').insert({
        name: formData.name,
        email: formData.email || null,
        phone: formData.phone || null,
        job_title: formData.job_title || null,
        company_name: formData.company_name || null,
        linkedin_url: formData.linkedin_url || null,
        lead_source: formData.lead_source || null,
        lead_score: formData.lead_score,
        notes: formData.notes || null,
      });

      if (error) throw error;

      onSuccess();
      onClose();
    } catch (error) {
      console.error('Error creating contact:', error);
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
          <h2 className="text-2xl font-bold text-white">Add New Contact</h2>
          <button
            onClick={onClose}
            className="p-2 hover:bg-navy-light rounded-lg transition-colors text-slate-400 hover:text-white"
          >
            <X size={24} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div>
            <label className="block text-sm font-medium text-slate-300 mb-2">
              Name <span className="text-mint">*</span>
            </label>
            <input
              type="text"
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              required
              className="w-full px-4 py-2 bg-navy-dark border border-slate-700 rounded-lg text-white focus:outline-none focus:border-mint"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-300 mb-2">Email</label>
              <input
                type="email"
                value={formData.email}
                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                className="w-full px-4 py-2 bg-navy-dark border border-slate-700 rounded-lg text-white focus:outline-none focus:border-mint"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-300 mb-2">Phone</label>
              <input
                type="tel"
                value={formData.phone}
                onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                className="w-full px-4 py-2 bg-navy-dark border border-slate-700 rounded-lg text-white focus:outline-none focus:border-mint"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-300 mb-2">Job Title</label>
              <input
                type="text"
                value={formData.job_title}
                onChange={(e) => setFormData({ ...formData, job_title: e.target.value })}
                className="w-full px-4 py-2 bg-navy-dark border border-slate-700 rounded-lg text-white focus:outline-none focus:border-mint"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-300 mb-2">Company</label>
              <input
                type="text"
                value={formData.company_name}
                onChange={(e) => setFormData({ ...formData, company_name: e.target.value })}
                className="w-full px-4 py-2 bg-navy-dark border border-slate-700 rounded-lg text-white focus:outline-none focus:border-mint"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-300 mb-2">LinkedIn URL</label>
            <input
              type="url"
              value={formData.linkedin_url}
              onChange={(e) => setFormData({ ...formData, linkedin_url: e.target.value })}
              placeholder="https://linkedin.com/in/..."
              className="w-full px-4 py-2 bg-navy-dark border border-slate-700 rounded-lg text-white focus:outline-none focus:border-mint"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-300 mb-2">Lead Source</label>
              <input
                type="text"
                value={formData.lead_source}
                onChange={(e) => setFormData({ ...formData, lead_source: e.target.value })}
                placeholder="e.g., Referral, Website, LinkedIn"
                className="w-full px-4 py-2 bg-navy-dark border border-slate-700 rounded-lg text-white focus:outline-none focus:border-mint"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-300 mb-2">Lead Score</label>
              <select
                value={formData.lead_score}
                onChange={(e) => setFormData({ ...formData, lead_score: e.target.value })}
                className="w-full px-4 py-2 bg-navy-dark border border-slate-700 rounded-lg text-white focus:outline-none focus:border-mint"
              >
                {LEAD_SCORES.map((score) => (
                  <option key={score} value={score}>
                    {score}
                  </option>
                ))}
              </select>
            </div>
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
              disabled={isSubmitting || !formData.name.trim()}
              className="flex-1 px-4 py-2 bg-mint text-[#111827] font-medium rounded-lg hover:bg-mint-dark transition-colors disabled:opacity-50"
            >
              {isSubmitting ? 'Creating...' : 'Create Contact'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
