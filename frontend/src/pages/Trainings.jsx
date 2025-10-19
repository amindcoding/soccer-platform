import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Textarea } from '@/components/ui/textarea';
import axios from 'axios';
import { Plus, Edit, Trash2, Dumbbell } from 'lucide-react';
import { toast } from 'sonner';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const getAuthHeaders = () => ({
  headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
});

export default function Trainings() {
  const [trainings, setTrainings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingTraining, setEditingTraining] = useState(null);
  const [formData, setFormData] = useState({
    title: '',
    training_date: '',
    start_time: '',
    end_time: '',
    location: '',
    focus_area: '',
    notes: ''
  });

  useEffect(() => {
    fetchTrainings();
  }, []);

  const fetchTrainings = async () => {
    try {
      const response = await axios.get(`${API}/trainings`, getAuthHeaders());
      setTrainings(response.data);
    } catch (error) {
      toast.error('Gagal memuat data latihan');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const payload = {
        ...formData,
        notes: formData.notes || null
      };

      if (editingTraining) {
        await axios.put(`${API}/trainings/${editingTraining.id}`, payload, getAuthHeaders());
        toast.success('Latihan berhasil diupdate');
      } else {
        await axios.post(`${API}/trainings`, payload, getAuthHeaders());
        toast.success('Latihan berhasil ditambahkan');
      }

      setDialogOpen(false);
      resetForm();
      fetchTrainings();
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Operasi gagal');
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Yakin ingin menghapus jadwal latihan ini?')) return;
    try {
      await axios.delete(`${API}/trainings/${id}`, getAuthHeaders());
      toast.success('Latihan berhasil dihapus');
      fetchTrainings();
    } catch (error) {
      toast.error('Gagal menghapus latihan');
    }
  };

  const handleEdit = (training) => {
    setEditingTraining(training);
    setFormData({
      title: training.title,
      training_date: training.training_date,
      start_time: training.start_time,
      end_time: training.end_time,
      location: training.location,
      focus_area: training.focus_area,
      notes: training.notes || ''
    });
    setDialogOpen(true);
  };

  const resetForm = () => {
    setFormData({
      title: '',
      training_date: '',
      start_time: '',
      end_time: '',
      location: '',
      focus_area: '',
      notes: ''
    });
    setEditingTraining(null);
  };

  const handleDialogChange = (open) => {
    setDialogOpen(open);
    if (!open) resetForm();
  };

  if (loading) {
    return <div className="text-white">Loading...</div>;
  }

  return (
    <div data-testid="trainings-page">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-4xl font-bold text-white mb-2" style={{ fontFamily: 'Space Grotesk' }}>
            Training Schedule
          </h1>
          <p className="text-slate-400">Kelola jadwal latihan tim</p>
        </div>
        <Dialog open={dialogOpen} onOpenChange={handleDialogChange}>
          <DialogTrigger asChild>
            <Button className="bg-emerald-600 hover:bg-emerald-700" data-testid="add-training-button">
              <Plus className="w-4 h-4 mr-2" />
              Tambah Latihan
            </Button>
          </DialogTrigger>
          <DialogContent className="bg-slate-900 border-slate-800 text-white max-w-2xl">
            <DialogHeader>
              <DialogTitle>{editingTraining ? 'Edit Latihan' : 'Tambah Latihan Baru'}</DialogTitle>
              <DialogDescription className="text-slate-400">
                Isi form di bawah untuk {editingTraining ? 'mengupdate' : 'menambahkan'} jadwal latihan
              </DialogDescription>
            </DialogHeader>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <Label>Judul</Label>
                <Input
                  data-testid="training-title-input"
                  value={formData.title}
                  onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                  required
                  className="bg-slate-800 border-slate-700"
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label>Tanggal</Label>
                  <Input
                    data-testid="training-date-input"
                    type="date"
                    value={formData.training_date}
                    onChange={(e) => setFormData({ ...formData, training_date: e.target.value })}
                    required
                    className="bg-slate-800 border-slate-700"
                  />
                </div>
                <div>
                  <Label>Lokasi</Label>
                  <Input
                    data-testid="training-location-input"
                    value={formData.location}
                    onChange={(e) => setFormData({ ...formData, location: e.target.value })}
                    required
                    className="bg-slate-800 border-slate-700"
                  />
                </div>
                <div>
                  <Label>Waktu Mulai</Label>
                  <Input
                    data-testid="training-start-time-input"
                    type="time"
                    value={formData.start_time}
                    onChange={(e) => setFormData({ ...formData, start_time: e.target.value })}
                    required
                    className="bg-slate-800 border-slate-700"
                  />
                </div>
                <div>
                  <Label>Waktu Selesai</Label>
                  <Input
                    data-testid="training-end-time-input"
                    type="time"
                    value={formData.end_time}
                    onChange={(e) => setFormData({ ...formData, end_time: e.target.value })}
                    required
                    className="bg-slate-800 border-slate-700"
                  />
                </div>
              </div>
              <div>
                <Label>Fokus Area</Label>
                <Input
                  data-testid="training-focus-input"
                  placeholder="e.g., Taktik, Kondisi Fisik, Shooting"
                  value={formData.focus_area}
                  onChange={(e) => setFormData({ ...formData, focus_area: e.target.value })}
                  required
                  className="bg-slate-800 border-slate-700"
                />
              </div>
              <div>
                <Label>Catatan</Label>
                <Textarea
                  data-testid="training-notes-input"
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
                <Button type="submit" className="bg-emerald-600 hover:bg-emerald-700" data-testid="training-submit-button">
                  {editingTraining ? 'Update' : 'Simpan'}
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6" data-testid="trainings-list">
        {trainings.map((training) => (
          <Card key={training.id} className="bg-slate-900 border-slate-800" data-testid="training-card">
            <CardHeader>
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 bg-emerald-500 rounded-lg flex items-center justify-center">
                  <Dumbbell className="w-6 h-6 text-white" />
                </div>
                <div>
                  <CardTitle className="text-white" data-testid="training-title">{training.title}</CardTitle>
                  <p className="text-sm text-slate-400">{training.training_date}</p>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <div className="space-y-2 mb-4">
                <div className="flex justify-between text-sm">
                  <span className="text-slate-400">Time:</span>
                  <span className="text-white">{training.start_time} - {training.end_time}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-slate-400">Location:</span>
                  <span className="text-white">{training.location}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-slate-400">Focus:</span>
                  <span className="text-emerald-400 font-medium">{training.focus_area}</span>
                </div>
              </div>
              {training.notes && (
                <div className="mb-4 p-3 bg-slate-800 rounded-lg">
                  <p className="text-xs text-slate-400">{training.notes}</p>
                </div>
              )}
              <div className="flex gap-2">
                <Button
                  size="sm"
                  variant="outline"
                  className="flex-1 border-slate-700 hover:bg-slate-800"
                  onClick={() => handleEdit(training)}
                  data-testid="edit-training-button"
                >
                  <Edit className="w-4 h-4 mr-1" />
                  Edit
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  className="flex-1 border-red-900 text-red-400 hover:bg-red-900/20"
                  onClick={() => handleDelete(training.id)}
                  data-testid="delete-training-button"
                >
                  <Trash2 className="w-4 h-4 mr-1" />
                  Delete
                </Button>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {trainings.length === 0 && (
        <Card className="bg-slate-900 border-slate-800">
          <CardContent className="p-12 text-center">
            <p className="text-slate-400" data-testid="no-trainings-message">Belum ada jadwal latihan.</p>
          </CardContent>
        </Card>
      )}
    </div>
  );
}