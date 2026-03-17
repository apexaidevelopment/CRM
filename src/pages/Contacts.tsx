import { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import { Contact, Deal } from '../types';
import { Plus, Search, Mail, Phone, Briefcase, ExternalLink, Trash2, AlertCircle, Ban } from 'lucide-react';
import NewContactModal from '../components/NewContactModal';
import ContactDetailModal from '../components/ContactDetailModal';
import { isStale } from '../lib/utils';

export default function Contacts() {
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [filteredContacts, setFilteredContacts] = useState<Contact[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedContact, setSelectedContact] = useState<Contact | null>(null);
  const [contactDeals, setContactDeals] = useState<Deal[]>([]);
  const [showNewContactModal, setShowNewContactModal] = useState(false);
  const [showArchived, setShowArchived] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchContacts();
  }, []);

  useEffect(() => {
    let filtered = contacts.filter((c) => (showArchived || !c.archived) && !c.do_not_contact);

    if (searchQuery.trim() !== '') {
      const query = searchQuery.toLowerCase();
      filtered = filtered.filter(
        (c) =>
          c.name.toLowerCase().includes(query) ||
          c.company_name?.toLowerCase().includes(query) ||
          c.email?.toLowerCase().includes(query)
      );
    }

    setFilteredContacts(filtered);
  }, [searchQuery, contacts, showArchived]);

  const fetchContacts = async () => {
    try {
      const { data } = await supabase.from('contacts').select('*').order('created_at', { ascending: false });

      if (data) {
        setContacts(data as Contact[]);
        setFilteredContacts(data as Contact[]);
      }
    } catch (error) {
      console.error('Error fetching contacts:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleContactClick = async (contact: Contact) => {
    setSelectedContact(contact);

    const { data } = await supabase.from('deals').select('*').eq('contact_id', contact.id);
    if (data) {
      setContactDeals(data as Deal[]);
    }
  };

  const handleDeleteContact = async (contactId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (!confirm('Are you sure you want to permanently delete this record? This cannot be undone.')) return;

    try {
      const { error } = await supabase.from('contacts').delete().eq('id', contactId);

      if (error) throw error;
      await fetchContacts();
      if (selectedContact?.id === contactId) {
        setSelectedContact(null);
      }
    } catch (error) {
      console.error('Error deleting contact:', error);
    }
  };

  const getLeadScoreBadgeColor = (score: string | null) => {
    switch (score) {
      case 'Hot':
        return 'bg-red-500/10 text-red-400';
      case 'Warm':
        return 'bg-orange/10 text-mint';
      case 'Cold':
        return 'bg-blue-500/10 text-blue-400';
      default:
        return 'bg-slate-700 text-slate-300';
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-slate-400">Loading contacts...</div>
      </div>
    );
  }

  return (
    <>
      <div className="space-y-6">
        <div className="flex justify-between items-center">
          <h1 className="text-3xl font-bold text-white">Contacts</h1>
          <div className="flex items-center space-x-4">
            <label className="flex items-center space-x-2 text-sm text-slate-300 cursor-pointer">
              <input
                type="checkbox"
                checked={showArchived}
                onChange={(e) => setShowArchived(e.target.checked)}
                className="w-4 h-4 rounded border-slate-700 bg-navy-dark text-mint focus:ring-mint focus:ring-offset-0"
              />
              <span>Show Archived</span>
            </label>
            <button
              onClick={() => setShowNewContactModal(true)}
              className="flex items-center space-x-2 px-4 py-2 bg-mint text-[#111827] font-medium rounded-lg hover:bg-mint-dark transition-colors"
            >
              <Plus size={20} />
              <span>Add New Contact</span>
            </button>
          </div>
        </div>

        <div className="bg-navy rounded-lg border border-slate-700 p-4">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-slate-400" size={20} />
            <input
              type="text"
              placeholder="Search by name, company, or email..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-2 bg-navy-dark border border-slate-700 rounded-lg text-white placeholder-slate-500 focus:outline-none focus:border-mint"
            />
          </div>
        </div>

        <div className="bg-navy rounded-lg border border-slate-700 overflow-hidden">
          <table className="w-full">
            <thead>
              <tr className="border-b border-slate-700">
                <th className="text-left px-6 py-4 text-sm font-semibold text-slate-300">Name</th>
                <th className="text-left px-6 py-4 text-sm font-semibold text-slate-300">Company</th>
                <th className="text-left px-6 py-4 text-sm font-semibold text-slate-300">Job Title</th>
                <th className="text-left px-6 py-4 text-sm font-semibold text-slate-300">Contact Info</th>
                <th className="text-left px-6 py-4 text-sm font-semibold text-slate-300">Lead Score</th>
                <th className="text-left px-6 py-4 text-sm font-semibold text-slate-300">Source</th>
                <th className="text-left px-6 py-4 text-sm font-semibold text-slate-300">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredContacts.length === 0 ? (
                <tr>
                  <td colSpan={7} className="text-center px-6 py-8 text-slate-400">
                    {searchQuery ? 'No contacts found matching your search' : 'No contacts yet'}
                  </td>
                </tr>
              ) : (
                filteredContacts.map((contact) => {
                  const contactIsStale = isStale(contact.last_activity_at, contact.created_at);

                  return (
                    <tr
                      key={contact.id}
                      className={`border-b border-slate-700 hover:bg-navy-dark cursor-pointer transition-colors ${
                        contact.archived ? 'opacity-50' : ''
                      }`}
                    >
                      <td className="px-6 py-4" onClick={() => handleContactClick(contact)}>
                        <div className="flex items-center space-x-2">
                          <div className="font-semibold text-white">{contact.name}</div>
                          {contactIsStale && !contact.archived && (
                            <span className="text-xs px-2 py-1 bg-amber-500/10 text-amber-500 rounded flex items-center space-x-1">
                              <AlertCircle size={12} />
                              <span>Stale</span>
                            </span>
                          )}
                          {contact.archived && (
                            <span className="text-xs px-2 py-1 bg-slate-700 text-slate-400 rounded">
                              Archived
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="px-6 py-4" onClick={() => handleContactClick(contact)}>
                        <div className="text-slate-300">{contact.company_name || '-'}</div>
                      </td>
                      <td className="px-6 py-4" onClick={() => handleContactClick(contact)}>
                        <div className="text-slate-300">{contact.job_title || '-'}</div>
                      </td>
                      <td className="px-6 py-4" onClick={() => handleContactClick(contact)}>
                        <div className="space-y-1">
                          {contact.email && (
                            <div className="flex items-center space-x-2 text-sm text-slate-400">
                              <Mail size={14} />
                              <span>{contact.email}</span>
                            </div>
                          )}
                          {contact.phone && (
                            <div className="flex items-center space-x-2 text-sm text-slate-400">
                              <Phone size={14} />
                              <span>{contact.phone}</span>
                            </div>
                          )}
                        </div>
                      </td>
                      <td className="px-6 py-4" onClick={() => handleContactClick(contact)}>
                        {contact.lead_score && (
                          <span className={`text-xs px-2 py-1 rounded ${getLeadScoreBadgeColor(contact.lead_score)}`}>
                            {contact.lead_score}
                          </span>
                        )}
                      </td>
                      <td className="px-6 py-4" onClick={() => handleContactClick(contact)}>
                        <div className="text-sm text-slate-400">{contact.lead_source || '-'}</div>
                      </td>
                      <td className="px-6 py-4">
                        <button
                          onClick={(e) => handleDeleteContact(contact.id, e)}
                          className="p-2 bg-red-500/10 text-red-500 rounded hover:bg-red-500/20 transition-colors"
                        >
                          <Trash2 size={14} />
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {contacts.filter((c) => c.do_not_contact).length > 0 && (
          <div className="mt-8">
            <details className="bg-navy rounded-lg border border-slate-700">
              <summary className="cursor-pointer p-4 font-semibold text-white hover:bg-navy-light transition-colors flex items-center space-x-2">
                <Ban size={18} className="text-red-500" />
                <span>Do Not Contact ({contacts.filter((c) => c.do_not_contact).length})</span>
              </summary>
              <div className="p-4 border-t border-slate-700 overflow-x-auto">
                <table className="w-full">
                  <tbody>
                    {contacts
                      .filter((c) => c.do_not_contact)
                      .map((contact) => (
                        <tr
                          key={contact.id}
                          onClick={() => handleContactClick(contact)}
                          className="border-b border-slate-700 hover:bg-navy-dark cursor-pointer transition-colors"
                        >
                          <td className="px-6 py-4">
                            <div className="flex items-center space-x-2">
                              <div className="font-semibold text-white">{contact.name}</div>
                              <span className="text-xs px-2 py-1 bg-red-500/10 text-red-500 rounded flex items-center space-x-1">
                                <Ban size={12} />
                                <span>DNC</span>
                              </span>
                            </div>
                          </td>
                          <td className="px-6 py-4">
                            <div className="text-slate-300">{contact.company_name || '-'}</div>
                          </td>
                          <td className="px-6 py-4">
                            <div className="text-slate-300">{contact.email || '-'}</div>
                          </td>
                        </tr>
                      ))}
                  </tbody>
                </table>
              </div>
            </details>
          </div>
        )}
      </div>

      {showNewContactModal && (
        <NewContactModal onClose={() => setShowNewContactModal(false)} onSuccess={fetchContacts} />
      )}

      {selectedContact && (
        <ContactDetailModal
          contact={selectedContact}
          deals={contactDeals}
          onClose={() => setSelectedContact(null)}
          onUpdate={fetchContacts}
        />
      )}
    </>
  );
}
