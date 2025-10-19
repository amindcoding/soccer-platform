import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import axios from 'axios';
import { Plus, Edit, Trash2, User } from 'lucide-react';
import { toast } from 'sonner';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const getAuthHeaders = () => ({
  headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
});

const positions = ['Goalkeeper', 'Defender', 'Midfielder', 'Forward'];

export default function Players() {
  const [players, setPlayers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingPlayer, setEditingPlayer] = useState(null);
  const [formData, setFormData] = useState({
    name: '',
    jersey_number: '',
    position: 'Midfielder',
    date_of_birth: '',
    nationality: '',
    height: '',
    weight: '',
    contract_start: '',
    contract_end: '',
    salary: '',
    market_value: ''
  });

  useEffect(() => {
    fetchPlayers();
  }, []);

  const fetchPlayers = async () => {
    try {
      const response = await axios.get(`${API}/players`, getAuthHeaders());
      setPlayers(response.data);
    } catch (error) {
      toast.error('Gagal memuat data pemain');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const payload = {
        ...formData,
        jersey_number: parseInt(formData.jersey_number),
        height: parseFloat(formData.height),
        weight: parseFloat(formData.weight),
        salary: parseFloat(formData.salary),
        market_value: parseFloat(formData.market_value)
      };

      if (editingPlayer) {
        await axios.put(`${API}/players/${editingPlayer.id}`, payload, getAuthHeaders());
        toast.success('Pemain berhasil diupdate');
      } else {
        await axios.post(`${API}/players`, payload, getAuthHeaders());
        toast.success('Pemain berhasil ditambahkan');
      }

      setDialogOpen(false);
      resetForm();
      fetchPlayers();
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Operasi gagal');
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Yakin ingin menghapus pemain ini?')) return;
    try {
      await axios.delete(`${API}/players/${id}`, getAuthHeaders());
      toast.success('Pemain berhasil dihapus');
      fetchPlayers();
    } catch (error) {
      toast.error('Gagal menghapus pemain');
    }
  };

  const handleEdit = (player) => {
    setEditingPlayer(player);
    setFormData({
      name: player.name,
      jersey_number: player.jersey_number.toString(),
      position: player.position,
      date_of_birth: player.date_of_birth,
      nationality: player.nationality,
      height: player.height.toString(),
      weight: player.weight.toString(),
      contract_start: player.contract_start,
      contract_end: player.contract_end,
      salary: player.salary.toString(),
      market_value: player.market_value.toString()
    });
    setDialogOpen(true);
  };

  const resetForm = () => {
    setFormData({
      name: '',
      jersey_number: '',
      position: 'Midfielder',
      date_of_birth: '',
      nationality: '',
      height: '',
      weight: '',
      contract_start: '',
      contract_end: '',
      salary: '',
      market_value: ''
    });
    setEditingPlayer(null);
  };

  const handleDialogChange = (open) => {
    setDialogOpen(open);
    if (!open) {
      resetForm();
    }
  };

  if (loading) {
    return <div className="text-white">Loading...</div>;
  }

  return (
    <div data-testid="players-page">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-4xl font-bold text-white mb-2" style={{ fontFamily: 'Space Grotesk' }}>
            Players Management
          </h1>
          <p className="text-slate-400">Kelola data pemain tim</p>
        </div>
        <Dialog open={dialogOpen} onOpenChange={handleDialogChange}>
          <DialogTrigger asChild>
            <Button className="bg-emerald-600 hover:bg-emerald-700" data-testid="add-player-button">
              <Plus className="w-4 h-4 mr-2" />
              Tambah Pemain
            </Button>
          </DialogTrigger>
          <DialogContent className="bg-slate-900 border-slate-800 text-white max-w-2xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>{editingPlayer ? 'Edit Pemain' : 'Tambah Pemain Baru'}</DialogTitle>
              <DialogDescription className="text-slate-400">
                Isi form di bawah untuk {editingPlayer ? 'mengupdate' : 'menambahkan'} pemain
              </DialogDescription>
            </DialogHeader>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label>Nama</Label>
                  <Input
                    data-testid="player-name-input"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    required
                    className="bg-slate-800 border-slate-700"
                  />
                </div>
                <div>
                  <Label>Nomor Jersey</Label>
                  <Input
                    data-testid="player-jersey-input"
                    type="number"
                    value={formData.jersey_number}
                    onChange={(e) => setFormData({ ...formData, jersey_number: e.target.value })}
                    required
                    className="bg-slate-800 border-slate-700"
                  />
                </div>
                <div>
                  <Label>Posisi</Label>
                  <Select value={formData.position} onValueChange={(value) => setFormData({ ...formData, position: value })}>
                    <SelectTrigger className="bg-slate-800 border-slate-700" data-testid="player-position-select">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {positions.map((pos) => (
                        <SelectItem key={pos} value={pos}>{pos}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label>Tanggal Lahir</Label>
                  <Input
                    data-testid="player-dob-input"
                    type="date"
                    value={formData.date_of_birth}
                    onChange={(e) => setFormData({ ...formData, date_of_birth: e.target.value })}
                    required
                    className="bg-slate-800 border-slate-700"
                  />
                </div>
                <div>
                  <Label>Kebangsaan</Label>
                  <Input
                    data-testid="player-nationality-input"
                    value={formData.nationality}
                    onChange={(e) => setFormData({ ...formData, nationality: e.target.value })}
                    required
                    className="bg-slate-800 border-slate-700"
                  />
                </div>
                <div>
                  <Label>Tinggi (cm)</Label>
                  <Input
                    data-testid="player-height-input"
                    type="number"
                    step="0.1"
                    value={formData.height}
                    onChange={(e) => setFormData({ ...formData, height: e.target.value })}
                    required
                    className="bg-slate-800 border-slate-700"
                  />
                </div>
                <div>
                  <Label>Berat (kg)</Label>
                  <Input
                    data-testid="player-weight-input"
                    type="number"
                    step="0.1"
                    value={formData.weight}
                    onChange={(e) => setFormData({ ...formData, weight: e.target.value })}
                    required
                    className="bg-slate-800 border-slate-700"
                  />
                </div>
                <div>
                  <Label>Kontrak Mulai</Label>
                  <Input
                    data-testid="player-contract-start-input"
                    type="date"
                    value={formData.contract_start}
                    onChange={(e) => setFormData({ ...formData, contract_start: e.target.value })}
                    required
                    className="bg-slate-800 border-slate-700"
                  />
                </div>
                <div>
                  <Label>Kontrak Berakhir</Label>
                  <Input
                    data-testid="player-contract-end-input"
                    type="date"
                    value={formData.contract_end}
                    onChange={(e) => setFormData({ ...formData, contract_end: e.target.value })}
                    required
                    className="bg-slate-800 border-slate-700"
                  />
                </div>
                <div>
                  <Label>Gaji ($)</Label>
                  <Input
                    data-testid="player-salary-input"
                    type="number"
                    step="0.01"
                    value={formData.salary}
                    onChange={(e) => setFormData({ ...formData, salary: e.target.value })}
                    required
                    className="bg-slate-800 border-slate-700"
                  />
                </div>
                <div>
                  <Label>Nilai Pasar ($)</Label>
                  <Input
                    data-testid="player-market-value-input"
                    type="number"
                    step="0.01"
                    value={formData.market_value}
                    onChange={(e) => setFormData({ ...formData, market_value: e.target.value })}
                    required
                    className="bg-slate-800 border-slate-700"
                  />
                </div>
              </div>
              <div className="flex justify-end gap-2">
                <Button type="button" variant="outline" onClick={() => handleDialogChange(false)}>
                  Batal
                </Button>
                <Button type="submit" className="bg-emerald-600 hover:bg-emerald-700" data-testid="player-submit-button">
                  {editingPlayer ? 'Update' : 'Simpan'}
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6" data-testid="players-list">
        {players.map((player) => (
          <Card key={player.id} className="bg-slate-900 border-slate-800" data-testid="player-card">
            <CardHeader>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 bg-emerald-500 rounded-full flex items-center justify-center">
                    <User className="w-6 h-6 text-white" />
                  </div>
                  <div>
                    <CardTitle className="text-white text-lg" data-testid="player-name">{player.name}</CardTitle>
                    <p className="text-sm text-slate-400">#{player.jersey_number}</p>
                  </div>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <div className="space-y-2 mb-4">
                <div className="flex justify-between text-sm">
                  <span className="text-slate-400">Position:</span>
                  <span className="text-white font-medium">{player.position}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-slate-400">Nationality:</span>
                  <span className="text-white">{player.nationality}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-slate-400">Market Value:</span>
                  <span className="text-emerald-400 font-semibold">${player.market_value.toLocaleString()}</span>
                </div>
              </div>
              <div className="flex gap-2">
                <Button
                  size="sm"
                  variant="outline"
                  className="flex-1 border-slate-700 hover:bg-slate-800"
                  onClick={() => handleEdit(player)}
                  data-testid="edit-player-button"
                >
                  <Edit className="w-4 h-4 mr-1" />
                  Edit
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  className="flex-1 border-red-900 text-red-400 hover:bg-red-900/20"
                  onClick={() => handleDelete(player.id)}
                  data-testid="delete-player-button"
                >
                  <Trash2 className="w-4 h-4 mr-1" />
                  Delete
                </Button>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {players.length === 0 && (
        <Card className="bg-slate-900 border-slate-800">
          <CardContent className="p-12 text-center">
            <p className="text-slate-400" data-testid="no-players-message">Belum ada pemain. Tambahkan pemain pertama Anda!</p>
          </CardContent>
        </Card>
      )}
    </div>
  );
}