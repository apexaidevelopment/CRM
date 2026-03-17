import { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import { Deal, Contact, PipelineSection, PipelineStageData } from '../types';
import { Plus, Calendar, Archive, Trash2, AlertCircle, Ban, Settings2 } from 'lucide-react';
import EditableDealPanel from '../components/EditableDealPanel';
import NewDealModal from '../components/NewDealModal';
import QuickNotePopover from '../components/QuickNotePopover';
import PipelineSectionManager from '../components/PipelineSectionManager';
import { isStale, getDaysInStage, getDaysInStageColor } from '../lib/utils';

export default function Pipeline() {
  const [deals, setDeals] = useState<Deal[]>([]);
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [sections, setSections] = useState<PipelineSection[]>([]);
  const [selectedDeal, setSelectedDeal] = useState<Deal | null>(null);
  const [showNewDealModal, setShowNewDealModal] = useState(false);
  const [showArchived, setShowArchived] = useState(false);
  const [loading, setLoading] = useState(true);
  const [dragOverStageId, setDragOverStageId] = useState<string | null>(null);
  const [assignedFilter, setAssignedFilter] = useState<string>('All');
  const [showSectionManager, setShowSectionManager] = useState(false);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const [
        { data: dealsData },
        { data: contactsData },
        { data: sectionsData },
        { data: stagesData },
      ] = await Promise.all([
        supabase.from('deals').select('*, contact:contacts(*)').order('created_at', { ascending: false }),
        supabase.from('contacts').select('*'),
        supabase.from('pipeline_sections').select('*').order('position', { ascending: true }),
        supabase.from('pipeline_stages').select('*').order('position', { ascending: true }),
      ]);

      if (dealsData) setDeals(dealsData as Deal[]);
      if (contactsData) setContacts(contactsData as Contact[]);

      if (sectionsData && stagesData) {
        const enriched: PipelineSection[] = sectionsData.map((s) => ({
          ...s,
          stages: (stagesData as PipelineStageData[]).filter((st) => st.section_id === s.id),
        }));
        setSections(enriched);
      }
    } catch (error) {
      console.error('Error fetching data:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleDealClick = (deal: Deal) => setSelectedDeal(deal);

  const handleDealUpdate = async (updatedDeal: Deal) => {
    setDeals((prev) => prev.map((d) => (d.id === updatedDeal.id ? updatedDeal : d)));
    setSelectedDeal(updatedDeal);
  };

  const handleDragStart = (e: React.DragEvent, dealId: string) => {
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('dealId', dealId);
  };

  const handleDragOver = (e: React.DragEvent, stageId: string) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    setDragOverStageId(stageId);
  };

  const handleDragLeave = () => setDragOverStageId(null);

  const handleDrop = async (e: React.DragEvent, stageName: string) => {
    e.preventDefault();
    const dealId = e.dataTransfer.getData('dealId');
    setDragOverStageId(null);
    if (!dealId) return;

    const deal = deals.find((d) => d.id === dealId);
    if (!deal || deal.pipeline_stage === stageName) return;

    try {
      const { error } = await supabase
        .from('deals')
        .update({ pipeline_stage: stageName, stage_changed_at: new Date().toISOString() })
        .eq('id', dealId);
      if (error) throw error;
      setDeals((prev) =>
        prev.map((d) =>
          d.id === dealId
            ? { ...d, pipeline_stage: stageName as Deal['pipeline_stage'], stage_changed_at: new Date().toISOString() }
            : d
        )
      );
    } catch (error) {
      console.error('Error updating deal stage:', error);
    }
  };

  const handleArchiveDeal = async (dealId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (!confirm('Archive this deal? You can restore it later from the archived view.')) return;
    try {
      const { error } = await supabase.from('deals').update({ archived: true }).eq('id', dealId);
      if (error) throw error;
      await fetchData();
    } catch (error) {
      console.error('Error archiving deal:', error);
    }
  };

  const handleDeleteDeal = async (dealId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (!confirm('Are you sure you want to permanently delete this record? This cannot be undone.')) return;
    try {
      const { error } = await supabase.from('deals').delete().eq('id', dealId);
      if (error) throw error;
      await fetchData();
      if (selectedDeal?.id === dealId) setSelectedDeal(null);
    } catch (error) {
      console.error('Error deleting deal:', error);
    }
  };

  const formatCurrency = (value: number | string | null | undefined) => {
    if (value === null || value === undefined || value === '') return '£0';
    const num = typeof value === 'string' ? parseFloat(value) : value;
    if (isNaN(num)) return '£0';
    return new Intl.NumberFormat('en-GB', {
      style: 'currency',
      currency: 'GBP',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(num);
  };

  const formatFollowUpDate = (dateString: string | null | undefined) => {
    if (!dateString) return null;
    return new Date(dateString).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
  };

  const isFollowUpOverdue = (dateString: string | null | undefined) => {
    if (!dateString) return false;
    return dateString <= new Date().toISOString().split('T')[0];
  };

  const filteredDeals =
    assignedFilter === 'All' ? deals : deals.filter((d) => d.assigned_to === assignedFilter);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-slate-400">Loading pipeline...</div>
      </div>
    );
  }

  const renderDealCard = (deal: Deal) => {
    const dealIsStale = isStale(deal.last_activity_at, deal.created_at);
    const daysInStage = getDaysInStage(deal.stage_changed_at);
    const daysColor = getDaysInStageColor(daysInStage);
    const followUpDate = formatFollowUpDate(deal.next_follow_up_date);
    const followUpOverdue = isFollowUpOverdue(deal.next_follow_up_date);
    const services = deal.services || [];
    const retainerNum =
      typeof deal.retainer_value === 'string'
        ? parseFloat(deal.retainer_value as unknown as string)
        : deal.retainer_value || 0;

    return (
      <div
        key={deal.id}
        draggable={!deal.archived}
        onDragStart={(e) => handleDragStart(e, deal.id)}
        className={`bg-navy-light rounded-lg border border-slate-700 hover:border-mint/30 transition-all hover:-translate-y-px cursor-move relative border-l-2 border-l-mint/50 ${
          deal.archived ? 'opacity-50 cursor-not-allowed' : ''
        }`}
      >
        <div onClick={() => handleDealClick(deal)} className="p-3 pb-2">
          <div className="flex justify-between items-start mb-1">
            <div className="flex-1 min-w-0 pr-1">
              <h4 className="font-semibold text-white text-sm leading-snug truncate">
                {deal.company_name}
              </h4>
              {deal.contact_name && (
                <p className="text-xs text-slate-400 mt-0.5 truncate">{deal.contact_name}</p>
              )}
            </div>
            <div onClick={(e) => e.stopPropagation()} className="flex-shrink-0">
              <QuickNotePopover dealId={deal.id} onNoteSaved={fetchData} />
            </div>
          </div>

          <div className="flex items-center gap-1 flex-wrap mt-1.5">
            <span className="font-semibold text-mint text-xs">{formatCurrency(deal.deal_value)}</span>
            {retainerNum > 0 && (
              <span className="text-xs text-slate-400">/ {formatCurrency(retainerNum)}/mo</span>
            )}
          </div>

          {followUpDate && (
            <div
              className={`flex items-center gap-1 mt-1.5 text-xs ${
                followUpOverdue ? 'text-amber-400' : 'text-slate-400'
              }`}
            >
              <Calendar size={10} />
              <span>Follow up: {followUpDate}</span>
            </div>
          )}

          {services.length > 0 && (
            <div className="flex flex-wrap gap-1 mt-1.5">
              {services.slice(0, 2).map((s) => (
                <span key={s} className="text-xs px-1.5 py-0.5 bg-slate-700 text-slate-300 rounded">
                  {s}
                </span>
              ))}
              {services.length > 2 && (
                <span className="text-xs px-1.5 py-0.5 bg-slate-700 text-slate-400 rounded">
                  +{services.length - 2}
                </span>
              )}
            </div>
          )}

          <div className="flex flex-wrap gap-1 mt-1.5">
            {daysInStage > 0 && (
              <span className={`text-xs font-medium ${daysColor}`}>{daysInStage}d in stage</span>
            )}
            {deal.assigned_to && (
              <span
                className={`text-xs px-1.5 py-0.5 rounded font-medium ${
                  deal.assigned_to === 'Raff'
                    ? 'bg-mint/20 text-mint'
                    : deal.assigned_to === 'Louis'
                    ? 'bg-blue-500/20 text-blue-400'
                    : 'bg-slate-700 text-slate-300'
                }`}
              >
                {deal.assigned_to}
              </span>
            )}
            {dealIsStale && !deal.archived && (
              <span className="text-xs px-1.5 py-0.5 bg-amber-500/10 text-amber-500 rounded flex items-center gap-1">
                <AlertCircle size={10} />
                <span>Stale</span>
              </span>
            )}
            {deal.do_not_contact && (
              <span className="text-xs px-1.5 py-0.5 bg-red-500/10 text-red-500 rounded flex items-center gap-1">
                <Ban size={10} />
                <span>DNC</span>
              </span>
            )}
            {deal.archived && (
              <span className="text-xs px-1.5 py-0.5 bg-slate-700 text-slate-400 rounded">Archived</span>
            )}
          </div>
        </div>

        <div className="flex items-center gap-2 px-3 pb-2 pt-1 border-t border-slate-700/50">
          {dealIsStale && !deal.archived && (
            <button
              onClick={(e) => handleArchiveDeal(deal.id, e)}
              className="flex items-center gap-1 text-xs px-1.5 py-0.5 bg-amber-500/10 text-amber-500 rounded hover:bg-amber-500/20 transition-colors"
            >
              <Archive size={10} />
              <span>Archive</span>
            </button>
          )}
          <button
            onClick={(e) => handleDeleteDeal(deal.id, e)}
            className="text-xs p-1 text-red-500/60 hover:text-red-500 rounded hover:bg-red-500/10 transition-colors ml-auto"
          >
            <Trash2 size={11} />
          </button>
        </div>
      </div>
    );
  };

  const renderStageColumn = (stage: PipelineStageData, sectionColor: string) => {
    const stageDeals = filteredDeals.filter(
      (d) =>
        d.pipeline_stage === stage.name &&
        (showArchived || !d.archived) &&
        !d.do_not_contact
    );
    const stageValue = stageDeals.reduce((sum, d) => {
      const v = typeof d.deal_value === 'string' ? parseFloat(d.deal_value as unknown as string) : d.deal_value || 0;
      return sum + (isNaN(v as number) ? 0 : (v as number));
    }, 0);

    return (
      <div
        key={stage.id}
        className="flex-shrink-0 w-72"
        onDragOver={(e) => handleDragOver(e, stage.id)}
        onDragLeave={handleDragLeave}
        onDrop={(e) => handleDrop(e, stage.name)}
      >
        <div
          className={`bg-navy rounded-lg border p-3 h-full transition-colors ${
            dragOverStageId === stage.id
              ? 'border-opacity-60 bg-white/5'
              : 'border-slate-700'
          }`}
          style={{
            borderTopColor: sectionColor,
            borderTopWidth: 2,
          }}
        >
          <div className="mb-3">
            <div className="flex justify-between items-center mb-1">
              <h3 className="font-semibold text-white text-sm">{stage.name}</h3>
              <span className="text-xs px-2 py-0.5 bg-slate-700 text-slate-300 rounded">
                {stageDeals.length}
              </span>
            </div>
            <p className="text-xs text-slate-400">{formatCurrency(stageValue)}</p>
          </div>
          <div className="space-y-2">{stageDeals.map(renderDealCard)}</div>
        </div>
      </div>
    );
  };

  return (
    <>
      <div className="space-y-6">
        <div className="flex justify-between items-center">
          <h1 className="text-3xl font-bold text-white">Pipeline</h1>
          <div className="flex items-center space-x-4">
            <div className="flex items-center space-x-2 bg-navy border border-slate-700 rounded-lg p-1">
              {['All', 'Raff', 'Louis'].map((filter) => (
                <button
                  key={filter}
                  onClick={() => setAssignedFilter(filter)}
                  className={`px-3 py-1 rounded text-sm font-medium transition-colors ${
                    assignedFilter === filter
                      ? 'bg-mint text-[#111827]'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  {filter}
                </button>
              ))}
            </div>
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
              onClick={() => setShowSectionManager(true)}
              className="flex items-center space-x-2 px-3 py-2 bg-slate-700 text-slate-300 rounded-lg hover:bg-slate-600 hover:text-white transition-colors text-sm"
            >
              <Settings2 size={16} />
              <span>Sections</span>
            </button>
            <button
              onClick={() => setShowNewDealModal(true)}
              className="flex items-center space-x-2 px-4 py-2 bg-mint text-[#111827] rounded-lg hover:bg-mint-dark transition-colors font-medium"
            >
              <Plus size={20} />
              <span>Add New Deal</span>
            </button>
          </div>
        </div>

        {sections.length === 0 && (
          <div className="flex flex-col items-center justify-center py-16 text-center">
            <Settings2 size={40} className="text-slate-600 mb-4" />
            <p className="text-slate-400 mb-2">No pipeline sections yet</p>
            <button
              onClick={() => setShowSectionManager(true)}
              className="text-mint hover:underline text-sm"
            >
              Create your first section
            </button>
          </div>
        )}

        <div className="space-y-8">
          {sections.map((section) => {
            const hasStages = (section.stages ?? []).length > 0;
            return (
              <div key={section.id}>
                <div className="flex items-center gap-3 mb-3">
                  <div
                    className="w-3 h-3 rounded-full flex-shrink-0"
                    style={{ backgroundColor: section.color }}
                  />
                  <h2 className="text-base font-semibold text-white tracking-wide">{section.name}</h2>
                  <div className="flex-1 h-px bg-slate-700/60" />
                  <span className="text-xs text-slate-500">
                    {(section.stages ?? []).length} stage{(section.stages ?? []).length !== 1 ? 's' : ''}
                  </span>
                </div>

                {!hasStages ? (
                  <div className="flex items-center gap-2 py-4 px-4 bg-slate-800/30 rounded-lg border border-dashed border-slate-700">
                    <p className="text-sm text-slate-500">
                      No stages in this section.{' '}
                      <button
                        onClick={() => setShowSectionManager(true)}
                        className="text-mint hover:underline"
                      >
                        Add stages
                      </button>
                    </p>
                  </div>
                ) : (
                  <div className="flex space-x-4 overflow-x-auto pb-2">
                    {(section.stages ?? []).map((stage) =>
                      renderStageColumn(stage, section.color)
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {deals.filter((d) => d.do_not_contact).length > 0 && (
          <div className="mt-8">
            <details className="bg-navy rounded-lg border border-slate-700">
              <summary className="cursor-pointer p-4 font-semibold text-white hover:bg-navy-light transition-colors flex items-center space-x-2">
                <Ban size={18} className="text-red-500" />
                <span>Do Not Contact ({deals.filter((d) => d.do_not_contact).length})</span>
              </summary>
              <div className="p-4 space-y-3 border-t border-slate-700">
                {deals
                  .filter((d) => d.do_not_contact)
                  .map((deal) => (
                    <div
                      key={deal.id}
                      onClick={() => handleDealClick(deal)}
                      className="bg-navy-light rounded-lg p-4 border border-red-500/30 hover:border-red-500/50 transition-colors cursor-pointer"
                    >
                      <div className="flex justify-between items-start mb-2">
                        <div>
                          <h4 className="font-semibold text-white">{deal.company_name}</h4>
                          {deal.contact_name && (
                            <p className="text-xs text-slate-400 mt-1">{deal.contact_name}</p>
                          )}
                        </div>
                        <span className="text-xs px-2 py-1 bg-red-500/10 text-red-500 rounded flex items-center space-x-1">
                          <Ban size={12} />
                          <span>DNC</span>
                        </span>
                      </div>
                      <div className="flex items-center justify-between text-sm">
                        <span className="text-slate-400">{deal.pipeline_stage}</span>
                        <span className="text-mint font-semibold text-xs">
                          {formatCurrency(deal.deal_value)}
                        </span>
                      </div>
                    </div>
                  ))}
              </div>
            </details>
          </div>
        )}
      </div>

      {selectedDeal && (
        <>
          <div className="fixed inset-0 z-40" onClick={() => setSelectedDeal(null)} />
          <EditableDealPanel
            deal={selectedDeal}
            contacts={contacts}
            onClose={() => setSelectedDeal(null)}
            onUpdate={handleDealUpdate}
          />
        </>
      )}

      {showNewDealModal && (
        <NewDealModal
          contacts={contacts}
          onClose={() => setShowNewDealModal(false)}
          onSuccess={fetchData}
        />
      )}

      {showSectionManager && (
        <PipelineSectionManager
          sections={sections}
          onClose={() => setShowSectionManager(false)}
          onSave={() => {
            fetchData();
          }}
        />
      )}
    </>
  );
}
