import { useState, useEffect } from 'react';
import { X, Mail, Phone, Briefcase, ExternalLink, PoundSterling, RotateCcw, Ban } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { Contact, Deal, Note, LEAD_SCORES } from '../types';

interface ContactDetailModalProps {
  contact: Contact;
  deals: Deal[];
  onClose: () => void;
  onUpdate: () => void;
}

export default function ContactDetailModal({ contact, deals, onClose, onUpdate }: ContactDetailModalProps) {
  const [editedContact, setEditedContact] = useState(contact);
  const [isSaving, setIsSaving] = useState(false);
  const [notes, setNotes] = useState<Note[]>([]);
  const [newNote, setNewNote] = useState('');

  useEffect(() => {
    fetchNotes();
  }, [contact.id]);

  const fetchNotes = async () => {
    const { data } = await supabase
      .from('notes')
      .select('*')
      .eq('record_id', contact.id)
      .eq('record_type', 'contact')
      .order('created_at', { ascending: false });

    if (data) setNotes(data as Note[]);
  };

  const handleSave = async () => {
    setIsSaving(true);
    try {
      const { error } = await supabase
        .from('contacts')
        .update({
          name: editedContact.name,
          email: editedContact.email,
          phone: editedContact.phone,
          job_title: editedContact.job_title,
          company_name: editedContact.company_name,
          linkedin_url: editedContact.linkedin_url,
          lead_source: editedContact.lead_source,
          lead_score: editedContact.lead_score,
          notes: editedContact.notes,
          do_not_contact: editedContact.do_not_contact,
        })
        .eq('id', contact.id);

      if (error) throw error;

      onUpdate();
      onClose();
    } catch (error) {
      console.error('Error updating contact:', error);
    } finally {
      setIsSaving(false);
    }
  };

  const handleAddNote = async () => {
    if (!newNote.trim()) return;

    try {
      const { error } = await supabase.from('notes').insert({
        record_id: contact.id,
        record_type: 'contact',
        body: newNote,
      });

      if (error) throw error;

      setNewNote('');
      fetchNotes();
    } catch (error) {
      console.error('Error adding note:', error);
    }
  };

  const handleDeleteNote = async (noteId: string) => {
    if (!confirm('Delete this note? This cannot be undone.')) return;

    try {
      const { error } = await supabase.from('notes').delete().eq('id', noteId);

      if (error) throw error;
      fetchNotes();
    } catch (error) {
      console.error('Error deleting note:', error);
    }
  };

  const handleToggleDNC = () => {
    setEditedContact({ ...editedContact, do_not_contact: !editedContact.do_not_contact });
  };

  const handleReengage = async () => {
    try {
      const today = new Date().toISOString();

      const { error: contactError } = await supabase
        .from('contacts')
        .update({ archived: false, last_activity_at: today })
        .eq('id', contact.id);

      if (contactError) throw contactError;

      const { error: activityError } = await supabase.from('activities').insert({
        contact_id: contact.id,
        type: 'Note',
        summary: 'Re-engaged — returned to active pipeline',
        outcome: 'Neutral',
        date: today,
      });

      if (activityError) throw activityError;

      onUpdate();
      onClose();
    } catch (error) {
      console.error('Error re-engaging contact:', error);
    }
  };

  const formatCurrency = (value: number | null) => {
    if (!value) return '£0';
    return new Intl.NumberFormat('en-GB', {
      style: 'currency',
      currency: 'GBP',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(value);
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-GB', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4" onClick={onClose}>
      <div
        className="bg-navy rounded-lg border border-slate-700 w-full max-w-3xl max-h-[90vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sticky top-0 bg-navy border-b border-slate-700 p-6 flex justify-between items-center">
          <div>
            <h2 className="text-2xl font-bold text-white">{editedContact.name}</h2>
            {editedContact.company_name && (
              <p className="text-slate-400">{editedContact.company_name}</p>
            )}
            {contact.archived && (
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
          {contact.archived && (
            <div className="bg-orange/10 border border-mint rounded-lg p-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-mint font-semibold mb-1">This contact is archived</h3>
                  <p className="text-sm text-slate-300">Re-engage to return them to the active contacts</p>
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
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-300 mb-2">Name</label>
              <input
                type="text"
                value={editedContact.name}
                onChange={(e) => setEditedContact({ ...editedContact, name: e.target.value })}
                className="w-full px-4 py-2 bg-navy-dark border border-slate-700 rounded-lg text-white focus:outline-none focus:border-mint"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-300 mb-2">Job Title</label>
              <input
                type="text"
                value={editedContact.job_title || ''}
                onChange={(e) => setEditedContact({ ...editedContact, job_title: e.target.value })}
                className="w-full px-4 py-2 bg-navy-dark border border-slate-700 rounded-lg text-white focus:outline-none focus:border-mint"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-300 mb-2">Company</label>
            <input
              type="text"
              value={editedContact.company_name || ''}
              onChange={(e) => setEditedContact({ ...editedContact, company_name: e.target.value })}
              className="w-full px-4 py-2 bg-navy-dark border border-slate-700 rounded-lg text-white focus:outline-none focus:border-mint"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-300 mb-2">Email</label>
              <input
                type="email"
                value={editedContact.email || ''}
                onChange={(e) => setEditedContact({ ...editedContact, email: e.target.value })}
                className="w-full px-4 py-2 bg-navy-dark border border-slate-700 rounded-lg text-white focus:outline-none focus:border-mint"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-300 mb-2">Phone</label>
              <input
                type="tel"
                value={editedContact.phone || ''}
                onChange={(e) => setEditedContact({ ...editedContact, phone: e.target.value })}
                className="w-full px-4 py-2 bg-navy-dark border border-slate-700 rounded-lg text-white focus:outline-none focus:border-mint"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-300 mb-2">LinkedIn URL</label>
            <input
              type="url"
              value={editedContact.linkedin_url || ''}
              onChange={(e) => setEditedContact({ ...editedContact, linkedin_url: e.target.value })}
              className="w-full px-4 py-2 bg-navy-dark border border-slate-700 rounded-lg text-white focus:outline-none focus:border-mint"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-300 mb-2">Lead Source</label>
              <input
                type="text"
                value={editedContact.lead_source || ''}
                onChange={(e) => setEditedContact({ ...editedContact, lead_source: e.target.value })}
                className="w-full px-4 py-2 bg-navy-dark border border-slate-700 rounded-lg text-white focus:outline-none focus:border-mint"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-300 mb-2">Lead Score</label>
              <select
                value={editedContact.lead_score || ''}
                onChange={(e) => setEditedContact({ ...editedContact, lead_score: e.target.value as any })}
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
              value={editedContact.notes || ''}
              onChange={(e) => setEditedContact({ ...editedContact, notes: e.target.value })}
              rows={4}
              className="w-full px-4 py-2 bg-navy-dark border border-slate-700 rounded-lg text-white focus:outline-none focus:border-mint resize-none"
            />
          </div>

          <div>
            <div className="flex justify-between items-center mb-2">
              <label className="block text-sm font-medium text-slate-300">Do Not Contact</label>
              <button
                onClick={handleToggleDNC}
                type="button"
                className={`px-3 py-1 rounded text-sm font-medium ${
                  editedContact.do_not_contact
                    ? 'bg-red-500/10 text-red-500 hover:bg-red-500/20'
                    : 'bg-slate-700 text-slate-300 hover:bg-slate-600'
                }`}
              >
                {editedContact.do_not_contact ? 'Remove DNC' : 'Mark as DNC'}
              </button>
            </div>
            {editedContact.do_not_contact && (
              <div className="bg-red-500/10 border border-red-500/30 rounded-lg p-3">
                <div className="flex items-center space-x-2 text-red-500">
                  <Ban size={16} />
                  <span className="text-sm font-medium">This contact is marked Do Not Contact</span>
                </div>
              </div>
            )}
          </div>

          <div>
            <h3 className="text-lg font-semibold text-white mb-4">Timestamped Notes</h3>
            <div className="space-y-3 mb-4">
              {notes.length === 0 ? (
                <p className="text-slate-400 text-sm">No notes yet</p>
              ) : (
                notes.map((note) => (
                  <div key={note.id} className="bg-navy-dark rounded-lg p-3 border border-slate-700">
                    <div className="flex justify-between items-start mb-2">
                      <span className="text-xs text-slate-500">{formatDate(note.created_at)}</span>
                      <button
                        onClick={() => handleDeleteNote(note.id)}
                        className="text-slate-500 hover:text-red-500 text-xs"
                      >
                        Delete
                      </button>
                    </div>
                    <p className="text-sm text-slate-300">{note.body}</p>
                  </div>
                ))
              )}
            </div>
            <div className="space-y-2">
              <textarea
                value={newNote}
                onChange={(e) => setNewNote(e.target.value)}
                placeholder="Add a new note..."
                className="w-full px-4 py-2 bg-navy-dark border border-slate-700 rounded-lg text-white focus:outline-none focus:border-mint min-h-[80px] resize-none"
              />
              <button
                type="button"
                onClick={handleAddNote}
                className="px-4 py-2 bg-mint text-[#111827] font-medium rounded-lg hover:bg-mint-dark transition-colors"
              >
                Add Note
              </button>
            </div>
          </div>

          <button
            onClick={handleSave}
            disabled={isSaving}
            className="w-full px-4 py-2 bg-mint text-[#111827] font-medium rounded-lg hover:bg-mint-dark transition-colors disabled:opacity-50"
          >
            {isSaving ? 'Saving...' : 'Save Changes'}
          </button>

          <div className="border-t border-slate-700 pt-6">
            <h3 className="text-lg font-semibold text-white mb-4">Linked Deals</h3>
            {deals.length === 0 ? (
              <p className="text-slate-400 text-sm">No deals linked to this contact</p>
            ) : (
              <div className="space-y-3">
                {deals.map((deal) => (
                  <div key={deal.id} className="bg-navy-dark rounded-lg p-4 border border-slate-700">
                    <div className="flex justify-between items-start mb-2">
                      <h4 className="font-semibold text-white">{deal.company_name}</h4>
                      <span className="text-xs px-2 py-1 bg-orange/10 text-mint rounded">
                        {deal.pipeline_stage}
                      </span>
                    </div>
                    <div className="flex items-center space-x-4 text-sm text-slate-400">
                      <div className="flex items-center space-x-1">
                        <PoundSterling size={14} />
                        <span>{formatCurrency(deal.deal_value)}</span>
                      </div>
                      {deal.services && deal.services.length > 0 && (
                        <div className="flex flex-wrap gap-1">
                          {deal.services.slice(0, 2).map((service, idx) => (
                            <span key={idx} className="text-xs px-2 py-1 bg-slate-700 rounded">
                              {service}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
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
