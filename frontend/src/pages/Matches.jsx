import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import axios from 'axios';
import { Plus, Edit, Trash2, Trophy } from 'lucide-react';
import { toast } from 'sonner';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const getAuthHeaders = () => ({
  headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
});

const statuses = ['Scheduled', 'Ongoing', 'Completed', 'Cancelled'];

export default function Matches() {
  const [matches, setMatches] = useState([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingMatch, setEditingMatch] = useState(null);
  const [formData, setFormData] = useState({
    opponent: '',
    match_date: '',
    location: '',
    is_home: true,
    status: 'Scheduled',
    our_score: '',
    opponent_score: '',
    attendance: '',
    notes: ''
  });

  useEffect(() => {
    fetchMatches();
  }, []);

  const fetchMatches = async () => {
    try {
      const response = await axios.get(`${API}/matches`, getAuthHeaders());
      setMatches(response.data);
    } catch (error) {
      toast.error('Gagal memuat data pertandingan');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const payload = {
        ...formData,
        is_home: formData.is_home === 'true' || formData.is_home === true,
        our_score: formData.our_score ? parseInt(formData.our_score) : null,
        opponent_score: formData.opponent_score ? parseInt(formData.opponent_score) : null,
        attendance: formData.attendance ? parseInt(formData.attendance) : null,
        notes: formData.notes || null
      };

      if (editingMatch) {
        await axios.put(`${API}/matches/${editingMatch.id}`, payload, getAuthHeaders());
        toast.success('Pertandingan berhasil diupdate');
      } else {
        await axios.post(`${API}/matches`, payload, getAuthHeaders());
        toast.success('Pertandingan berhasil ditambahkan');
      }

      setDialogOpen(false);
      resetForm();
      fetchMatches();
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Operasi gagal');
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Yakin ingin menghapus pertandingan ini?')) return;
    try {
      await axios.delete(`${API}/matches/${id}`, getAuthHeaders());
      toast.success('Pertandingan berhasil dihapus');
      fetchMatches();
    } catch (error) {
      toast.error('Gagal menghapus pertandingan');
    }
  };

  const handleEdit = (match) => {
    setEditingMatch(match);
    setFormData({
      opponent: match.opponent,
      match_date: match.match_date,
      location: match.location,
      is_home: match.is_home,
      status: match.status,
      our_score: match.our_score?.toString() || '',
      opponent_score: match.opponent_score?.toString() || '',
      attendance: match.attendance?.toString() || '',
      notes: match.notes || ''
    });
    setDialogOpen(true);
  };

  const resetForm = () => {
    setFormData({
      opponent: '',
      match_date: '',
      location: '',
      is_home: true,
      status: 'Scheduled',
      our_score: '',
      opponent_score: '',
      attendance: '',
      notes: ''
    });
    setEditingMatch(null);
  };

  const handleDialogChange = (open) => {
    setDialogOpen(open);
    if (!open) resetForm();
  };

  if (loading) {
    return <div className="text-white">Loading...</div>;
  }

  const getStatusColor = (status) => {
    switch (status) {
      case 'Completed': return 'bg-emerald-500/20 text-emerald-400';
      case 'Ongoing': return 'bg-blue-500/20 text-blue-400';
      case 'Scheduled': return 'bg-amber-500/20 text-amber-400';
      case 'Cancelled': return 'bg-red-500/20 text-red-400';
      default: return 'bg-slate-500/20 text-slate-400';
    }
  };

  return (
    <div data-testid="matches-page">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-4xl font-bold text-white mb-2" style={{ fontFamily: 'Space Grotesk' }}>
            Matches & Schedule
          </h1>
          <p className="text-slate-400">Kelola jadwal dan hasil pertandingan</p>
        </div>
        <Dialog open={dialogOpen} onOpenChange={handleDialogChange}>
          <DialogTrigger asChild>
            <Button className="bg-emerald-600 hover:bg-emerald-700" data-testid="add-match-button">
              <Plus className="w-4 h-4 mr-2" />
              Tambah Pertandingan
            </Button>
          </DialogTrigger>
          <DialogContent className="bg-slate-900 border-slate-800 text-white max-w-2xl">
            <DialogHeader>
              <DialogTitle>{editingMatch ? 'Edit Pertandingan' : 'Tambah Pertandingan Baru'}</DialogTitle>
              <DialogDescription className="text-slate-400">
                Isi form di bawah untuk {editingMatch ? 'mengupdate' : 'menambahkan'} pertandingan
              </DialogDescription>
            </DialogHeader>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label>Lawan</Label>
                  <Input
                    data-testid="match-opponent-input"
                    value={formData.opponent}
                    onChange={(e) => setFormData({ ...formData, opponent: e.target.value })}
                    required
                    className="bg-slate-800 border-slate-700"
                  />
                </div>
                <div>
                  <Label>Tanggal</Label>
                  <Input
                    data-testid="match-date-input"
                    type="date"
                    value={formData.match_date}
                    onChange={(e) => setFormData({ ...formData, match_date: e.target.value })}
                    required
                    className="bg-slate-800 border-slate-700"
                  />
                </div>
                <div>
                  <Label>Lokasi</Label>
                  <Input
                    data-testid="match-location-input"
                    value={formData.location}
                    onChange={(e) => setFormData({ ...formData, location: e.target.value })}
                    required
                    className="bg-slate-800 border-slate-700"
                  />
                </div>
                <div>
                  <Label>Kandang/Tandang</Label>
                  <Select value={formData.is_home.toString()} onValueChange={(value) => setFormData({ ...formData, is_home: value === 'true' })}>
                    <SelectTrigger className="bg-slate-800 border-slate-700" data-testid="match-home-select">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="true">Kandang</SelectItem>
                      <SelectItem value="false">Tandang</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label>Status</Label>
                  <Select value={formData.status} onValueChange={(value) => setFormData({ ...formData, status: value })}>
                    <SelectTrigger className="bg-slate-800 border-slate-700" data-testid="match-status-select">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {statuses.map((status) => (
                        <SelectItem key={status} value={status}>{status}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label>Jumlah Penonton</Label>
                  <Input
                    data-testid="match-attendance-input"
                    type="number"
                    value={formData.attendance}
                    onChange={(e) => setFormData({ ...formData, attendance: e.target.value })}
                    className="bg-slate-800 border-slate-700"
                  />
                </div>
                <div>
                  <Label>Skor Kita</Label>
                  <Input
                    data-testid="match-our-score-input"
                    type="number"
                    value={formData.our_score}
                    onChange={(e) => setFormData({ ...formData, our_score: e.target.value })}
                    className="bg-slate-800 border-slate-700"
                  />
                </div>
                <div>
                  <Label>Skor Lawan</Label>
                  <Input
                    data-testid="match-opponent-score-input"
                    type="number"
                    value={formData.opponent_score}
                    onChange={(e) => setFormData({ ...formData, opponent_score: e.target.value })}
                    className="bg-slate-800 border-slate-700"
                  />
                </div>
              </div>
              <div>
                <Label>Catatan</Label>
                <Textarea
                  data-testid="match-notes-input"
                  value={formData.notes}
                  onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                  className="bg-slate-800 border-slate-700"
                  rows={3}
                />
              </div>
              <div className="flex justify-end gap-2">
                <Button type="button" variant="outline" onClick={() => handleDialogChange(false)}>
                  Batal
                </Button>
                <Button type="submit" className="bg-emerald-600 hover:bg-emerald-700" data-testid="match-submit-button">
                  {editingMatch ? 'Update' : 'Simpan'}
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      <div className="space-y-4" data-testid="matches-list">
        {matches.map((match) => (
          <Card key={match.id} className="bg-slate-900 border-slate-800" data-testid="match-card">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 bg-emerald-500 rounded-lg flex items-center justify-center">
                    <Trophy className="w-6 h-6 text-white" />
                  </div>
                  <div>
                    <h3 className="text-xl font-bold text-white" data-testid="match-opponent">
                      vs {match.opponent}
                    </h3>
                    <p className="text-sm text-slate-400">
                      {match.match_date} • {match.location} • {match.is_home ? 'Kandang' : 'Tandang'}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-4">
                  {match.our_score !== null && match.opponent_score !== null && (
                    <div className="text-center">
                      <div className="text-2xl font-bold text-white">
                        {match.our_score} - {match.opponent_score}
                      </div>
                    </div>
                  )}
                  <span className={`px-3 py-1 rounded-full text-xs font-medium ${getStatusColor(match.status)}`}>
                    {match.status}
                  </span>
                  <div className="flex gap-2">
                    <Button
                      size="sm"
                      variant="outline"
                      className="border-slate-700 hover:bg-slate-800"
                      onClick={() => handleEdit(match)}
                      data-testid="edit-match-button"
                    >
                      <Edit className="w-4 h-4" />
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      className="border-red-900 text-red-400 hover:bg-red-900/20"
                      onClick={() => handleDelete(match.id)}
                      data-testid="delete-match-button"
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </div>
                </div>
              </div>
              {match.notes && (
                <div className="mt-4 p-3 bg-slate-800 rounded-lg">
                  <p className="text-sm text-slate-400">{match.notes}</p>
                </div>
              )}
            </CardContent>
          </Card>
        ))}
      </div>

      {matches.length === 0 && (
        <Card className="bg-slate-900 border-slate-800">
          <CardContent className="p-12 text-center">
            <p className="text-slate-400" data-testid="no-matches-message">Belum ada pertandingan terjadwal.</p>
          </CardContent>
        </Card>
      )}
    </div>
  );
}