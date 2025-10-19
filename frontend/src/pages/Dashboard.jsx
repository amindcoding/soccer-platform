import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import axios from 'axios';
import { Users, Calendar, HeartPulse, DollarSign } from 'lucide-react';
import { toast } from 'sonner';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const getAuthHeaders = () => ({
  headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
});

export default function Dashboard() {
  const [dashboardData, setDashboardData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    try {
      const response = await axios.get(`${API}/dashboard`, getAuthHeaders());
      setDashboardData(response.data);
    } catch (error) {
      toast.error('Gagal memuat data dashboard');
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return <div className="text-white">Loading...</div>;
  }

  const stats = [
    {
      title: 'Total Players',
      value: dashboardData?.total_players || 0,
      icon: Users,
      color: 'bg-emerald-500',
      testId: 'total-players-stat'
    },
    {
      title: 'Total Matches',
      value: dashboardData?.total_matches || 0,
      icon: Calendar,
      color: 'bg-blue-500',
      testId: 'total-matches-stat'
    },
    {
      title: 'Active Injuries',
      value: dashboardData?.active_injuries || 0,
      icon: HeartPulse,
      color: 'bg-red-500',
      testId: 'active-injuries-stat'
    },
    {
      title: 'Total Expenses',
      value: `$${(dashboardData?.total_expenses || 0).toLocaleString()}`,
      icon: DollarSign,
      color: 'bg-amber-500',
      testId: 'total-expenses-stat'
    },
  ];

  return (
    <div data-testid="dashboard-page">
      <div className="mb-8">
        <h1 className="text-4xl font-bold text-white mb-2" style={{ fontFamily: 'Space Grotesk' }}>
          Dashboard
        </h1>
        <p className="text-slate-400">Overview tim dan statistik terkini</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        {stats.map((stat) => {
          const Icon = stat.icon;
          return (
            <Card key={stat.title} className="bg-slate-900 border-slate-800" data-testid={stat.testId}>
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-slate-400 mb-1">{stat.title}</p>
                    <p className="text-3xl font-bold text-white">{stat.value}</p>
                  </div>
                  <div className={`w-12 h-12 ${stat.color} rounded-lg flex items-center justify-center`}>
                    <Icon className="w-6 h-6 text-white" />
                  </div>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card className="bg-slate-900 border-slate-800">
          <CardHeader>
            <CardTitle className="text-white">Upcoming Matches</CardTitle>
          </CardHeader>
          <CardContent>
            {dashboardData?.upcoming_matches?.length > 0 ? (
              <div className="space-y-3" data-testid="upcoming-matches-list">
                {dashboardData.upcoming_matches.map((match) => (
                  <div
                    key={match.id}
                    className="flex items-center justify-between p-3 bg-slate-800 rounded-lg"
                    data-testid="match-item"
                  >
                    <div>
                      <p className="font-semibold text-white">{match.opponent}</p>
                      <p className="text-sm text-slate-400">{match.match_date}</p>
                    </div>
                    <span className="text-xs px-2 py-1 bg-emerald-500/20 text-emerald-400 rounded">
                      {match.location}
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-slate-400" data-testid="no-upcoming-matches">Tidak ada pertandingan mendatang</p>
            )}
          </CardContent>
        </Card>

        <Card className="bg-slate-900 border-slate-800">
          <CardHeader>
            <CardTitle className="text-white">Recent Injuries</CardTitle>
          </CardHeader>
          <CardContent>
            {dashboardData?.recent_injuries?.length > 0 ? (
              <div className="space-y-3" data-testid="recent-injuries-list">
                {dashboardData.recent_injuries.map((injury) => (
                  <div
                    key={injury.id}
                    className="flex items-center justify-between p-3 bg-slate-800 rounded-lg"
                    data-testid="injury-item"
                  >
                    <div>
                      <p className="font-semibold text-white">{injury.injury_type}</p>
                      <p className="text-sm text-slate-400">{injury.injury_date}</p>
                    </div>
                    <span className="text-xs px-2 py-1 bg-red-500/20 text-red-400 rounded">
                      {injury.status}
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-slate-400" data-testid="no-recent-injuries">Tidak ada cedera aktif</p>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}