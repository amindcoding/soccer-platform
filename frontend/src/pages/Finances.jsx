import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import axios from 'axios';
import { Plus, Trash2, DollarSign, TrendingUp, TrendingDown } from 'lucide-react';
import { toast } from 'sonner';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const getAuthHeaders = () => ({
  headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
});

const transactionTypes = ['Salary', 'Transfer In', 'Transfer Out', 'Expense', 'Income'];

export default function Finances() {
  const [finances, setFinances] = useState([]);
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [formData, setFormData] = useState({
    transaction_type: 'Expense',
    amount: '',
    description: '',
    transaction_date: new Date().toISOString().split('T')[0]
  });

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const [financesRes, summaryRes] = await Promise.all([
        axios.get(`${API}/finances`, getAuthHeaders()),
        axios.get(`${API}/finances/summary`, getAuthHeaders())
      ]);
      setFinances(financesRes.data);
      setSummary(summaryRes.data);
    } catch (error) {
      toast.error('Gagal memuat data keuangan');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const payload = {
        ...formData,
        amount: parseFloat(formData.amount)
      };

      await axios.post(`${API}/finances`, payload, getAuthHeaders());
      toast.success('Transaksi berhasil ditambahkan');

      setDialogOpen(false);
      resetForm();
      fetchData();
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Operasi gagal');
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Yakin ingin menghapus transaksi ini?')) return;
    try {
      await axios.delete(`${API}/finances/${id}`, getAuthHeaders());
      toast.success('Transaksi berhasil dihapus');
      fetchData();
    } catch (error) {
      toast.error('Gagal menghapus transaksi');
    }
  };

  const resetForm = () => {
    setFormData({
      transaction_type: 'Expense',
      amount: '',
      description: '',
      transaction_date: new Date().toISOString().split('T')[0]
    });
  };

  const handleDialogChange = (open) => {
    setDialogOpen(open);
    if (!open) resetForm();
  };

  const getTypeColor = (type) => {
    switch (type) {
      case 'Income':
      case 'Transfer Out':
        return 'text-emerald-400';
      case 'Expense':
      case 'Salary':
      case 'Transfer In':
        return 'text-red-400';
      default:
        return 'text-slate-400';
    }
  };

  const getTypeIcon = (type) => {
    switch (type) {
      case 'Income':
      case 'Transfer Out':
        return <TrendingUp className="w-5 h-5 text-emerald-400" />;
      case 'Expense':
      case 'Salary':
      case 'Transfer In':
        return <TrendingDown className="w-5 h-5 text-red-400" />;
      default:
        return <DollarSign className="w-5 h-5 text-slate-400" />;
    }
  };

  if (loading) {
    return <div className="text-white">Loading...</div>;
  }

  return (
    <div data-testid="finances-page">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-4xl font-bold text-white mb-2" style={{ fontFamily: 'Space Grotesk' }}>
            Financial Management
          </h1>
          <p className="text-slate-400">Kelola keuangan tim</p>
        </div>
        <Dialog open={dialogOpen} onOpenChange={handleDialogChange}>
          <DialogTrigger asChild>
            <Button className="bg-emerald-600 hover:bg-emerald-700" data-testid="add-transaction-button">
              <Plus className="w-4 h-4 mr-2" />
              Tambah Transaksi
            </Button>
          </DialogTrigger>
          <DialogContent className="bg-slate-900 border-slate-800 text-white">
            <DialogHeader>
              <DialogTitle>Tambah Transaksi Baru</DialogTitle>
              <DialogDescription className="text-slate-400">
                Isi form di bawah untuk menambahkan transaksi
              </DialogDescription>
            </DialogHeader>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <Label>Tipe Transaksi</Label>
                <Select value={formData.transaction_type} onValueChange={(value) => setFormData({ ...formData, transaction_type: value })}>
                  <SelectTrigger className="bg-slate-800 border-slate-700" data-testid="transaction-type-select">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {transactionTypes.map((type) => (
                      <SelectItem key={type} value={type}>{type}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label>Jumlah ($)</Label>
                <Input
                  data-testid="transaction-amount-input"
                  type="number"
                  step="0.01"
                  value={formData.amount}
                  onChange={(e) => setFormData({ ...formData, amount: e.target.value })}
                  required
                  className="bg-slate-800 border-slate-700"
                />
              </div>
              <div>
                <Label>Deskripsi</Label>
                <Input
                  data-testid="transaction-description-input"
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  required
                  className="bg-slate-800 border-slate-700"
                />
              </div>
              <div>
                <Label>Tanggal</Label>
                <Input
                  data-testid="transaction-date-input"
                  type="date"
                  value={formData.transaction_date}
                  onChange={(e) => setFormData({ ...formData, transaction_date: e.target.value })}
                  required
                  className="bg-slate-800 border-slate-700"
                />
              </div>
              <div className="flex justify-end gap-2">
                <Button type="button" variant="outline" onClick={() => handleDialogChange(false)}>
                  Batal
                </Button>
                <Button type="submit" className="bg-emerald-600 hover:bg-emerald-700" data-testid="transaction-submit-button">
                  Simpan
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      {summary && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          <Card className="bg-slate-900 border-slate-800" data-testid="total-income-card">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-slate-400 mb-1">Total Income</p>
                  <p className="text-3xl font-bold text-emerald-400">${summary.total_income.toLocaleString()}</p>
                </div>
                <div className="w-12 h-12 bg-emerald-500 rounded-lg flex items-center justify-center">
                  <TrendingUp className="w-6 h-6 text-white" />
                </div>
              </div>
            </CardContent>
          </Card>
          <Card className="bg-slate-900 border-slate-800" data-testid="total-expense-card">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-slate-400 mb-1">Total Expense</p>
                  <p className="text-3xl font-bold text-red-400">${summary.total_expense.toLocaleString()}</p>
                </div>
                <div className="w-12 h-12 bg-red-500 rounded-lg flex items-center justify-center">
                  <TrendingDown className="w-6 h-6 text-white" />
                </div>
              </div>
            </CardContent>
          </Card>
          <Card className="bg-slate-900 border-slate-800" data-testid="balance-card">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-slate-400 mb-1">Balance</p>
                  <p className={`text-3xl font-bold ${summary.balance >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>
                    ${summary.balance.toLocaleString()}
                  </p>
                </div>
                <div className="w-12 h-12 bg-amber-500 rounded-lg flex items-center justify-center">
                  <DollarSign className="w-6 h-6 text-white" />
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      <Card className="bg-slate-900 border-slate-800">
        <CardHeader>
          <CardTitle className="text-white">Riwayat Transaksi</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-3" data-testid="transactions-list">
            {finances.map((finance) => (
              <div
                key={finance.id}
                className="flex items-center justify-between p-4 bg-slate-800 rounded-lg"
                data-testid="transaction-item"
              >
                <div className="flex items-center gap-4">
                  <div className="w-10 h-10 bg-slate-700 rounded-lg flex items-center justify-center">
                    {getTypeIcon(finance.transaction_type)}
                  </div>
                  <div>
                    <p className="font-semibold text-white" data-testid="transaction-description">{finance.description}</p>
                    <p className="text-sm text-slate-400">
                      {finance.transaction_date} • {finance.transaction_type}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-4">
                  <p className={`text-xl font-bold ${getTypeColor(finance.transaction_type)}`}>
                    {['Income', 'Transfer Out'].includes(finance.transaction_type) ? '+' : '-'}
                    ${finance.amount.toLocaleString()}
                  </p>
                  <Button
                    size="sm"
                    variant="outline"
                    className="border-red-900 text-red-400 hover:bg-red-900/20"
                    onClick={() => handleDelete(finance.id)}
                    data-testid="delete-transaction-button"
                  >
                    <Trash2 className="w-4 h-4" />
                  </Button>
                </div>
              </div>
            ))}
          </div>
          {finances.length === 0 && (
            <p className="text-center text-slate-400 py-8" data-testid="no-transactions-message">Belum ada transaksi.</p>
          )}
        </CardContent>
      </Card>
    </div>
  );
}