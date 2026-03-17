import { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import { Activity, Deal, Contact, ACTIVITY_TYPES, ActivityType } from '../types';
import { Plus, Filter, Trash2 } from 'lucide-react';
import NewActivityModal from '../components/NewActivityModal';

export default function ActivityLog() {
  const [activities, setActivities] = useState<Activity[]>([]);
  const [filteredActivities, setFilteredActivities] = useState<Activity[]>([]);
  const [selectedType, setSelectedType] = useState<ActivityType | 'All'>('All');
  const [deals, setDeals] = useState<Deal[]>([]);
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [showNewActivityModal, setShowNewActivityModal] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchData();
  }, []);

  useEffect(() => {
    if (selectedType === 'All') {
      setFilteredActivities(activities);
    } else {
      setFilteredActivities(activities.filter((a) => a.type === selectedType));
    }
  }, [selectedType, activities]);

  const fetchData = async () => {
    try {
      const [{ data: activitiesData }, { data: dealsData }, { data: contactsData }] = await Promise.all([
        supabase
          .from('activities')
          .select('*, deal:deals(company_name), contact:contacts(name)')
          .order('date', { ascending: false }),
        supabase.from('deals').select('*'),
        supabase.from('contacts').select('*'),
      ]);

      if (activitiesData) setActivities(activitiesData as Activity[]);
      if (dealsData) setDeals(dealsData as Deal[]);
      if (contactsData) setContacts(contactsData as Contact[]);
    } catch (error) {
      console.error('Error fetching data:', error);
    } finally {
      setLoading(false);
    }
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-GB', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const handleDeleteActivity = async (activityId: string) => {
    if (!confirm('Delete this activity? This cannot be undone.')) return;

    try {
      const { error } = await supabase.from('activities').delete().eq('id', activityId);

      if (error) throw error;

      setActivities((prev) => prev.filter((a) => a.id !== activityId));
    } catch (error) {
      console.error('Error deleting activity:', error);
    }
  };

  const getOutcomeBadgeColor = (outcome: string | null) => {
    switch (outcome) {
      case 'Positive':
        return 'bg-emerald-500/10 text-emerald-400';
      case 'Negative':
        return 'bg-red-500/10 text-red-400';
      case 'Neutral':
        return 'bg-slate-700 text-slate-300';
      default:
        return 'bg-slate-700 text-slate-300';
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-slate-400">Loading activities...</div>
      </div>
    );
  }

  return (
    <>
      <div className="space-y-6">
        <div className="flex justify-between items-center">
          <h1 className="text-3xl font-bold text-white">Activity Log</h1>
          <button
            onClick={() => setShowNewActivityModal(true)}
            className="flex items-center space-x-2 px-4 py-2 bg-mint text-[#111827] font-medium rounded-lg hover:bg-mint-dark transition-colors"
          >
            <Plus size={20} />
            <span>Log Activity</span>
          </button>
        </div>

        <div className="bg-navy rounded-lg border border-slate-700 p-4">
          <div className="flex items-center space-x-2">
            <Filter size={20} className="text-slate-400" />
            <span className="text-sm text-slate-400">Filter by type:</span>
            <div className="flex space-x-2">
              <button
                onClick={() => setSelectedType('All')}
                className={`px-3 py-1 rounded text-sm transition-colors ${
                  selectedType === 'All'
                    ? 'bg-mint text-[#111827] font-medium'
                    : 'bg-navy-dark text-slate-300 hover:bg-navy-light'
                }`}
              >
                All
              </button>
              {ACTIVITY_TYPES.map((type) => (
                <button
                  key={type}
                  onClick={() => setSelectedType(type)}
                  className={`px-3 py-1 rounded text-sm transition-colors ${
                    selectedType === type
                      ? 'bg-mint text-[#111827] font-medium'
                      : 'bg-navy-dark text-slate-300 hover:bg-navy-light'
                  }`}
                >
                  {type}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="space-y-3">
          {filteredActivities.length === 0 ? (
            <div className="bg-navy rounded-lg border border-slate-700 p-8 text-center">
              <p className="text-slate-400">No activities found</p>
            </div>
          ) : (
            filteredActivities.map((activity) => (
              <div key={activity.id} className="bg-navy rounded-lg border border-slate-700 p-6 hover:border-mint transition-colors">
                <div className="flex justify-between items-start mb-3">
                  <div className="flex items-center space-x-3">
                    <span className="text-xs px-3 py-1 bg-slate-700 text-slate-300 rounded font-medium">
                      {activity.type}
                    </span>
                    {activity.outcome && (
                      <span className={`text-xs px-3 py-1 rounded font-medium ${getOutcomeBadgeColor(activity.outcome)}`}>
                        {activity.outcome}
                      </span>
                    )}
                  </div>
                  <div className="flex items-center space-x-3">
                    <span className="text-sm text-slate-500">{formatDate(activity.date)}</span>
                    <button
                      onClick={() => handleDeleteActivity(activity.id)}
                      className="text-slate-500 hover:text-red-500 transition-colors"
                      title="Delete activity"
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                </div>

                <p className="text-slate-200 mb-3">{activity.summary}</p>

                <div className="flex items-center space-x-4 text-sm text-slate-400">
                  {activity.deal && (
                    <div className="flex items-center space-x-1">
                      <span className="text-slate-500">Deal:</span>
                      <span className="text-slate-300">{activity.deal.company_name}</span>
                    </div>
                  )}
                  {activity.contact && (
                    <div className="flex items-center space-x-1">
                      <span className="text-slate-500">Contact:</span>
                      <span className="text-slate-300">{activity.contact.name}</span>
                    </div>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      {showNewActivityModal && (
        <NewActivityModal
          deals={deals}
          contacts={contacts}
          onClose={() => setShowNewActivityModal(false)}
          onSuccess={fetchData}
        />
      )}
    </>
  );
}
