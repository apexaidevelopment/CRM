import { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import { Deal } from '../types';
import { PoundSterling, Users, Repeat, Target } from 'lucide-react';

interface Stats {
  activeClients: number;
  monthlyRetainerValue: number;
  mrr: number;
  avgDealValue: number;
  winRate: number | null;
}

interface PipelineBreakdown {
  stage: string;
  count: number;
}

export default function Dashboard() {
  const [stats, setStats] = useState<Stats>({
    activeClients: 0,
    monthlyRetainerValue: 0,
    mrr: 0,
    avgDealValue: 0,
    winRate: null,
  });
  const [pipelineBreakdown, setPipelineBreakdown] = useState<PipelineBreakdown[]>([]);
  const [todaysFollowUps, setTodaysFollowUps] = useState<Deal[]>([]);
  const [allDeals, setAllDeals] = useState<Deal[]>([]);
  const [showAllContacts, setShowAllContacts] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    try {
      const today = new Date().toISOString().split('T')[0];

      const { data: deals } = await supabase.from('deals').select('*').order('company_name');

      if (deals) {
        setAllDeals(deals as Deal[]);

        const closedWon = deals.filter((d) => d.pipeline_stage === 'Closed Won');
        const closedLost = deals.filter((d) => d.pipeline_stage === 'Closed Lost');
        const nonLostDeals = deals.filter((d) => d.pipeline_stage !== 'Closed Lost');
        const totalClosed = closedWon.length + closedLost.length;
        const winRate = totalClosed > 0 ? (closedWon.length / totalClosed) * 100 : null;

        const mrr = closedWon.reduce((sum, d) => sum + (d.retainer_value || 0), 0);
        const avgDealValue =
          nonLostDeals.length > 0
            ? nonLostDeals.reduce((sum, d) => sum + (d.deal_value || 0), 0) / nonLostDeals.length
            : 0;

        setStats({
          activeClients: closedWon.length,
          monthlyRetainerValue: mrr,
          mrr,
          avgDealValue,
          winRate,
        });

        const stageGroups = deals.reduce((acc: Record<string, number>, deal) => {
          const stage = deal.pipeline_stage;
          acc[stage] = (acc[stage] || 0) + 1;
          return acc;
        }, {});

        const breakdown = Object.entries(stageGroups)
          .map(([stage, count]) => ({ stage, count }))
          .sort((a, b) => {
            const order = [
              'New Lead',
              'Qualified',
              'Discovery Booked',
              'Discovery Complete',
              'Proposal Sent',
              'Negotiation',
              'Closed Won',
              'Closed Lost',
            ];
            return order.indexOf(a.stage) - order.indexOf(b.stage);
          });

        setPipelineBreakdown(breakdown);

        const followUps = deals
          .filter((d) => d.next_follow_up_date && d.next_follow_up_date <= today)
          .sort((a, b) => (a.next_follow_up_date || '').localeCompare(b.next_follow_up_date || ''));

        setTodaysFollowUps(followUps as Deal[]);
      }
    } catch (error) {
      console.error('Error fetching dashboard data:', error);
    } finally {
      setLoading(false);
    }
  };

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('en-GB', {
      style: 'currency',
      currency: 'GBP',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(value);
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-GB', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    });
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-slate-400">Loading dashboard...</div>
      </div>
    );
  }

  const maxCount = Math.max(...pipelineBreakdown.map((item) => item.count), 1);

  const getStageColor = (stage: string) => {
    const colorMap: Record<string, string> = {
      'New Lead': '#2EFFA1',
      'Qualified': '#3B82F6',
      'Discovery Booked': '#8B5CF6',
      'Discovery Complete': '#F59E0B',
      'Proposal Sent': '#EC4899',
      'Negotiation': '#F97316',
      'Closed Won': '#10B981',
      'Closed Lost': '#EF4444',
    };
    return colorMap[stage] || '#64748B';
  };

  const getTextColor = (stage: string) => {
    const darkStages = ['Closed Lost'];
    return darkStages.includes(stage) ? '#ffffff' : '#111827';
  };

  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-bold text-white">Dashboard</h1>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
        <StatCard
          icon={Users}
          label="Active Clients"
          value={stats.activeClients.toString()}
          color="blue"
        />
        <StatCard
          icon={Repeat}
          label="Monthly Retainer Value"
          value={formatCurrency(stats.monthlyRetainerValue)}
          color="purple"
        />
        <StatCard
          icon={PoundSterling}
          label="MRR"
          value={formatCurrency(stats.mrr)}
          color="emerald"
        />
        <StatCard
          icon={PoundSterling}
          label="Avg Deal Value"
          value={formatCurrency(stats.avgDealValue)}
          color="mint"
        />
        <StatCard
          icon={Target}
          label="Win Rate"
          value={stats.winRate !== null ? `${stats.winRate.toFixed(1)}%` : '—'}
          color="mint"
          isWinRate={true}
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-navy rounded-lg border border-slate-700 p-6">
          <h2 className="text-xl font-semibold text-white mb-4">Today's Follow-Ups</h2>
          {todaysFollowUps.length === 0 ? (
            <p className="text-slate-400 text-sm">No follow-ups due today</p>
          ) : (
            <div className="space-y-3">
              {todaysFollowUps.map((deal) => (
                <div
                  key={deal.id}
                  className="bg-navy-light rounded-lg p-4 border border-slate-700 hover:border-mint/30 transition-colors"
                >
                  <div className="flex justify-between items-start mb-2">
                    <div>
                      <h4 className="font-semibold text-white">{deal.company_name}</h4>
                      {deal.contact_name && (
                        <p className="text-sm text-slate-400">{deal.contact_name}</p>
                      )}
                    </div>
                    <span className="text-xs px-2 py-1 bg-mint/10 text-mint rounded">
                      {deal.pipeline_stage}
                    </span>
                  </div>
                  {deal.next_action && (
                    <p className="text-sm text-slate-300 mb-2">
                      <span className="text-slate-500">Next: </span>
                      {deal.next_action}
                    </p>
                  )}
                  <div className="flex items-center justify-between text-xs text-slate-500">
                    <span>Due: {formatDate(deal.next_follow_up_date!)}</span>
                    {deal.deal_value && (
                      <span className="text-emerald-400">{formatCurrency(deal.deal_value)}</span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="bg-navy rounded-lg border border-slate-700 p-6">
          <h2 className="text-xl font-semibold text-white mb-4">Pipeline Stage Breakdown</h2>
          {pipelineBreakdown.length === 0 ? (
            <p className="text-slate-400 text-sm">No deals in pipeline yet</p>
          ) : (
            <>
              <div className="space-y-3 mb-6">
                {pipelineBreakdown.map((item) => {
                  const widthPercent = (item.count / maxCount) * 100;
                  const stageColor = getStageColor(item.stage);
                  const textColor = getTextColor(item.stage);
                  return (
                    <div key={item.stage}>
                      <div className="flex justify-between items-center mb-1">
                        <span className="text-sm text-slate-300">{item.stage}</span>
                        <span className="text-sm font-semibold text-white">{item.count}</span>
                      </div>
                      <div className="h-8 bg-slate-800 rounded-lg overflow-hidden">
                        <div
                          className="h-full flex items-center justify-start px-3 transition-all duration-500"
                          style={{ width: `${widthPercent}%`, backgroundColor: stageColor }}
                        >
                          {widthPercent > 15 && (
                            <span className="text-xs font-semibold" style={{ color: textColor }}>
                              {item.count} {item.count === 1 ? 'deal' : 'deals'}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="border-t border-slate-700 pt-4">
                <div className="grid grid-cols-2 gap-2 text-xs">
                  {[
                    { stage: 'New Lead', color: '#2EFFA1' },
                    { stage: 'Qualified', color: '#3B82F6' },
                    { stage: 'Discovery Booked', color: '#8B5CF6' },
                    { stage: 'Discovery Complete', color: '#F59E0B' },
                    { stage: 'Proposal Sent', color: '#EC4899' },
                    { stage: 'Negotiation', color: '#F97316' },
                    { stage: 'Closed Won', color: '#10B981' },
                    { stage: 'Closed Lost', color: '#EF4444' },
                  ].map((legend) => (
                    <div key={legend.stage} className="flex items-center space-x-2">
                      <div
                        className="w-3 h-3 rounded"
                        style={{ backgroundColor: legend.color }}
                      />
                      <span className="text-slate-400">{legend.stage}</span>
                    </div>
                  ))}
                </div>
              </div>
            </>
          )}
        </div>
      </div>

      <div className="bg-navy rounded-lg border border-slate-700 p-6">
        <div className="flex justify-between items-center mb-4">
          <h2 className="text-xl font-semibold text-white">All Contacts</h2>
          <button
            onClick={() => setShowAllContacts(!showAllContacts)}
            className="text-mint hover:text-mint-dark transition-colors text-sm font-medium"
          >
            {showAllContacts ? 'Hide' : 'Show All'}
          </button>
        </div>
        {showAllContacts && (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-slate-700">
                  <th className="text-left px-4 py-3 text-sm font-semibold text-slate-300">Contact Name</th>
                  <th className="text-left px-4 py-3 text-sm font-semibold text-slate-300">Company</th>
                  <th className="text-left px-4 py-3 text-sm font-semibold text-slate-300">Email</th>
                  <th className="text-left px-4 py-3 text-sm font-semibold text-slate-300">Deal Stage</th>
                </tr>
              </thead>
              <tbody>
                {allDeals.filter((d) => d.contact_name).length === 0 ? (
                  <tr>
                    <td colSpan={4} className="text-center px-4 py-8 text-slate-400">
                      No contacts yet
                    </td>
                  </tr>
                ) : (
                  allDeals
                    .filter((d) => d.contact_name)
                    .map((deal) => (
                      <tr key={deal.id} className="border-b border-slate-700 hover:bg-navy-dark transition-colors">
                        <td className="px-4 py-3 text-white">{deal.contact_name}</td>
                        <td className="px-4 py-3 text-slate-300">{deal.company_name}</td>
                        <td className="px-4 py-3 text-slate-300">{deal.contact_email || '—'}</td>
                        <td className="px-4 py-3">
                          <span className="text-xs px-2 py-1 bg-mint/10 text-mint rounded">
                            {deal.pipeline_stage}
                          </span>
                        </td>
                      </tr>
                    ))
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

interface StatCardProps {
  icon: React.ElementType;
  label: string;
  value: string;
  color: 'mint' | 'emerald' | 'blue' | 'purple';
  isWinRate?: boolean;
}

function StatCard({ icon: Icon, label, value, color, isWinRate = false }: StatCardProps) {
  const colorClasses = {
    mint: 'bg-mint/10 text-mint',
    emerald: 'bg-emerald-500/10 text-emerald-400',
    blue: 'bg-blue-500/10 text-blue-400',
    purple: 'bg-purple-500/10 text-purple-400',
  };

  return (
    <div className="bg-navy rounded-lg border border-slate-700 p-6">
      <div className={`w-12 h-12 rounded-lg ${colorClasses[color]} flex items-center justify-center mb-4`}>
        <Icon size={24} />
      </div>
      <p className="text-sm text-slate-400 mb-1">{label}</p>
      <p className={`text-2xl font-bold ${isWinRate ? 'text-mint' : 'text-white'}`}>{value}</p>
    </div>
  );
}
