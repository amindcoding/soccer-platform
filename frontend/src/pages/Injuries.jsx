import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import axios from 'axios';
import { Plus, Edit, Trash2, HeartPulse } from 'lucide-react';
import { toast } from 'sonner';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const getAuthHeaders = () => ({
  headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
});

const statuses = ['Active', 'Recovering', 'Recovered'];

export default function Injuries() {
  const [injuries, setInjuries] = useState([]);
  const [players, setPlayers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingInjury, setEditingInjury] = useState(null);
  const [formData, setFormData] = useState({
    player_id: '',
    injury_type: '',
    injury_date: '',
    expected_recovery_date: '',
    status: 'Active',
    description: '',
    treatment_notes: ''
  });

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const [injuriesRes, playersRes] = await Promise.all([
        axios.get(`${API}/injuries`, getAuthHeaders()),
        axios.get(`${API}/players`, getAuthHeaders())
      ]);
      setInjuries(injuriesRes.data);
      setPlayers(playersRes.data);
    } catch (error) {
      toast.error('Gagal memuat data');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const payload = {
        ...formData,
        description: formData.description || null,
        treatment_notes: formData.treatment_notes || null
      };

      if (editingInjury) {
        await axios.put(`${API}/injuries/${editingInjury.id}`, payload, getAuthHeaders());
        toast.success('Cedera berhasil diupdate');
      } else {
        await axios.post(`${API}/injuries`, payload, getAuthHeaders());
        toast.success('Cedera berhasil ditambahkan');
      }

      setDialogOpen(false);
      resetForm();
      fetchData();
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Operasi gagal');
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Yakin ingin menghapus data cedera ini?')) return;
    try {
      await axios.delete(`${API}/injuries/${id}`, getAuthHeaders());
      toast.success('Cedera berhasil dihapus');
      fetchData();
    } catch (error) {
      toast.error('Gagal menghapus cedera');
    }
  };

  const handleEdit = (injury) => {
    setEditingInjury(injury);
    setFormData({
      player_id: injury.player_id,
      injury_type: injury.injury_type,
      injury_date: injury.injury_date,
      expected_recovery_date: injury.expected_recovery_date,
      status: injury.status,
      description: injury.description || '',
      treatment_notes: injury.treatment_notes || ''
    });
    setDialogOpen(true);
  };

  const resetForm = () => {
    setFormData({
      player_id: '',
      injury_type: '',
      injury_date: '',
      expected_recovery_date: '',
      status: 'Active',
      description: '',
      treatment_notes: ''
    });
    setEditingInjury(null);
  };

  const handleDialogChange = (open) => {
    setDialogOpen(open);
    if (!open) resetForm();
  };

  const getPlayerName = (playerId) => {
    const player = players.find(p => p.id === playerId);
    return player ? player.name : 'Unknown Player';
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'Recovered': return 'bg-emerald-500/20 text-emerald-400';
      case 'Recovering': return 'bg-amber-500/20 text-amber-400';
      case 'Active': return 'bg-red-500/20 text-red-400';
      default: return 'bg-slate-500/20 text-slate-400';
    }
  };

  if (loading) {
    return <div className="text-white">Loading...</div>;
  }

  return (
    <div data-testid="injuries-page">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-4xl font-bold text-white mb-2" style={{ fontFamily: 'Space Grotesk' }}>
            Injury Tracking
          </h1>
          <p className="text-slate-400">Monitor cedera dan pemulihan pemain</p>
        </div>
        <Dialog open={dialogOpen} onOpenChange={handleDialogChange}>
          <DialogTrigger asChild>
            <Button className="bg-emerald-600 hover:bg-emerald-700" data-testid="add-injury-button">
              <Plus className="w-4 h-4 mr-2" />
              Tambah Cedera
            </Button>
          </DialogTrigger>
          <DialogContent className="bg-slate-900 border-slate-800 text-white max-w-2xl">
            <DialogHeader>
              <DialogTitle>{editingInjury ? 'Edit Cedera' : 'Tambah Cedera Baru'}</DialogTitle>
              <DialogDescription className="text-slate-400">
                Isi form di bawah untuk {editingInjury ? 'mengupdate' : 'menambahkan'} data cedera
              </DialogDescription>
            </DialogHeader>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <Label>Pemain</Label>
                <Select value={formData.player_id} onValueChange={(value) => setFormData({ ...formData, player_id: value })}>
                  <SelectTrigger className="bg-slate-800 border-slate-700" data-testid="injury-player-select">
                    <SelectValue placeholder="Pilih pemain" />
                  </SelectTrigger>
                  <SelectContent>
                    {players.map((player) => (
                      <SelectItem key={player.id} value={player.id}>
                        {player.name} (#{player.jersey_number})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label>Jenis Cedera</Label>
                  <Input
                    data-testid="injury-type-input"
                    placeholder="e.g., Hamstring, Ankle Sprain"
                    value={formData.injury_type}
                    onChange={(e) => setFormData({ ...formData, injury_type: e.target.value })}
                    required
                    className="bg-slate-800 border-slate-700"
                  />
                </div>
                <div>
                  <Label>Status</Label>
                  <Select value={formData.status} onValueChange={(value) => setFormData({ ...formData, status: value })}>
                    <SelectTrigger className="bg-slate-800 border-slate-700" data-testid="injury-status-select">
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
                  <Label>Tanggal Cedera</Label>
                  <Input
                    data-testid="injury-date-input"
                    type="date"
                    value={formData.injury_date}
                    onChange={(e) => setFormData({ ...formData, injury_date: e.target.value })}
                    required
                    className="bg-slate-800 border-slate-700"
                  />
                </div>
                <div>
                  <Label>Estimasi Pemulihan</Label>
                  <Input
                    data-testid="injury-recovery-date-input"
                    type="date"
                    value={formData.expected_recovery_date}
                    onChange={(e) => setFormData({ ...formData, expected_recovery_date: e.target.value })}
                    required
                    className="bg-slate-800 border-slate-700"
                  />
                </div>
              </div>
              <div>
                <Label>Deskripsi</Label>
                <Textarea
                  data-testid="injury-description-input"
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  className="bg-slate-800 border-slate-700"
                  rows={3}
                />
              </div>
              <div>
                <Label>Catatan Perawatan</Label>
                <Textarea
                  data-testid="injury-treatment-input"
                  value={formData.treatment_notes}
                  onChange={(e) => setFormData({ ...formData, treatment_notes: e.target.value })}
                  className="bg-slate-800 border-slate-700"
                  rows={3}
                />
              </div>
              <div className="flex justify-end gap-2">
                <Button type="button" variant="outline" onClick={() => handleDialogChange(false)}>
                  Batal
                </Button>
                <Button type="submit" className="bg-emerald-600 hover:bg-emerald-700" data-testid="injury-submit-button">
                  {editingInjury ? 'Update' : 'Simpan'}
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6" data-testid="injuries-list">
        {injuries.map((injury) => (
          <Card key={injury.id} className="bg-slate-900 border-slate-800" data-testid="injury-card">
            <CardHeader>
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 bg-red-500 rounded-lg flex items-center justify-center">
                  <HeartPulse className="w-6 h-6 text-white" />
                </div>
                <div>
                  <CardTitle className="text-white" data-testid="injury-player-name">{getPlayerName(injury.player_id)}</CardTitle>
                  <p className="text-sm text-slate-400">{injury.injury_type}</p>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <div className="space-y-2 mb-4">
                <div className="flex justify-between text-sm">
                  <span className="text-slate-400">Injury Date:</span>
                  <span className="text-white">{injury.injury_date}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-slate-400">Recovery:</span>
                  <span className="text-white">{injury.expected_recovery_date}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-slate-400">Status:</span>
                  <span className={`px-2 py-1 rounded text-xs font-medium ${getStatusColor(injury.status)}`}>
                    {injury.status}
                  </span>
                </div>
              </div>
              {injury.description && (
                <div className="mb-4 p-3 bg-slate-800 rounded-lg">
                  <p className="text-xs text-slate-400">{injury.description}</p>
                </div>
              )}
              <div className="flex gap-2">
                <Button
                  size="sm"
                  variant="outline"
                  className="flex-1 border-slate-700 hover:bg-slate-800"
                  onClick={() => handleEdit(injury)}
                  data-testid="edit-injury-button"
                >
                  <Edit className="w-4 h-4 mr-1" />
                  Edit
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  className="flex-1 border-red-900 text-red-400 hover:bg-red-900/20"
                  onClick={() => handleDelete(injury.id)}
                  data-testid="delete-injury-button"
                >
                  <Trash2 className="w-4 h-4 mr-1" />
                  Delete
                </Button>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {injuries.length === 0 && (
        <Card className="bg-slate-900 border-slate-800">
          <CardContent className="p-12 text-center">
            <p className="text-slate-400" data-testid="no-injuries-message">Tidak ada data cedera.</p>
          </CardContent>
        </Card>
      )}
    </div>
  );
}