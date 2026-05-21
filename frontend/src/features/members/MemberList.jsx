import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { api } from '../../services/api';
import DataTable from '../../components/ui/DataTable';
import Card from '../../components/ui/Card';
import Button from '../../components/ui/Button';
import FormInput from '../../components/forms/FormInput';
import SelectInput from '../../components/forms/SelectInput';
import Toast from '../../components/ui/Toast';
import { formatRupiah, formatDate } from '../../utils/format';
import { Search, UserPlus, Eye, Edit, UserCheck, UserX } from 'lucide-react';

const memberFormSchema = z.object({
  fullName: z.string().min(1, 'Nama lengkap wajib diisi'),
  nik: z.string().length(16, 'NIK harus 16 digit angka').regex(/^\d+$/, 'NIK hanya boleh berisi angka'),
  address: z.string().min(1, 'Alamat wajib diisi'),
  phone: z.string().min(10, 'Nomor HP minimal 10 digit').max(15, 'Nomor HP maksimal 15 digit'),
  email: z.string().email('Format email tidak valid').optional().nullable().or(z.literal('')),
  joinedDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Format tanggal bergabung harus YYYY-MM-DD'),
  status: z.enum(['aktif', 'nonaktif']).default('aktif'),
  userId: z.preprocess((val) => (val === '' ? null : val ? Number(val) : null), z.number().nullable().optional())
});

export const MemberList = () => {
  const navigate = useNavigate();
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1, limit: 10, total: 0 });
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  
  // Modal state
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingMember, setEditingMember] = useState(null);
  
  // Toast notifications
  const [toast, setToast] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const showToast = (message, type = 'success') => {
    setToast({ message, type });
  };

  const fetchMembers = async (page = 1) => {
    setLoading(true);
    try {
      const res = await api.get('/members', {
        page,
        limit: 10,
        search,
        status: statusFilter
      });
      if (res.status === 'success') {
        setData(res.data);
        setPagination(res.pagination);
      }
    } catch (err) {
      showToast(err.message || 'Gagal memuat daftar anggota', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchMembers(1);
    }, 400); // Debounce search input
    return () => clearTimeout(timer);
  }, [search, statusFilter]);

  const {
    register,
    handleSubmit,
    reset,
    setValue,
    formState: { errors }
  } = useForm({
    resolver: zodResolver(memberFormSchema),
    defaultValues: {
      fullName: '',
      nik: '',
      address: '',
      phone: '',
      email: '',
      joinedDate: new Date().toISOString().split('T')[0],
      status: 'aktif',
      userId: ''
    }
  });

  const openAddModal = () => {
    setEditingMember(null);
    reset({
      fullName: '',
      nik: '',
      address: '',
      phone: '',
      email: '',
      joinedDate: new Date().toISOString().split('T')[0],
      status: 'aktif',
      userId: ''
    });
    setIsModalOpen(true);
  };

  const openEditModal = (member) => {
    setEditingMember(member);
    reset({
      fullName: member.full_name,
      nik: member.nik,
      address: member.address,
      phone: member.phone,
      email: member.email || '',
      joinedDate: member.joined_date.split('T')[0],
      status: member.status,
      userId: member.user_id || ''
    });
    setIsModalOpen(true);
  };

  const handleToggleStatus = async (member) => {
    const nextStatus = member.status === 'aktif' ? 'nonaktif' : 'aktif';
    try {
      const res = await api.patch(`/members/${member.id}/status`, { status: nextStatus });
      if (res.status === 'success') {
        showToast(res.message);
        fetchMembers(pagination.page);
      }
    } catch (err) {
      showToast(err.message || 'Gagal merubah status anggota', 'error');
    }
  };

  const onSubmit = async (formData) => {
    setSubmitting(true);
    try {
      let res;
      if (editingMember) {
        res = await api.put(`/members/${editingMember.id}`, formData);
      } else {
        res = await api.post('/members', formData);
      }
      
      if (res.status === 'success') {
        showToast(res.message);
        setIsModalOpen(false);
        fetchMembers(editingMember ? pagination.page : 1);
      }
    } catch (err) {
      showToast(err.message || 'Gagal menyimpan data anggota', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const tableHeaders = [
    { key: 'member_number', label: 'No. Anggota', render: (val) => <span className="font-display font-black text-slate-900">{val}</span> },
    { key: 'full_name', label: 'Nama Lengkap' },
    { key: 'nik', label: 'NIK' },
    { key: 'phone', label: 'No. HP' },
    { 
      key: 'pokok_balance', 
      label: 'Pokok & Wajib', 
      render: (_, item) => (
        <div className="text-xs space-y-0.5">
          <p className="font-bold">Pokok: <span className="font-black text-slate-800">{formatRupiah(item.pokok_balance)}</span></p>
          <p className="font-bold text-slate-500">Wajib: <span>{formatRupiah(item.wajib_balance)}</span></p>
        </div>
      ) 
    },
    { 
      key: 'status', 
      label: 'Status', 
      render: (val) => (
        <span className={`memphis-badge capitalize ${val === 'aktif' ? 'bg-brand-mint' : 'bg-rose-100 text-rose-700 border-rose-900'}`}>
          {val}
        </span>
      )
    },
    {
      key: 'actions',
      label: 'Aksi',
      render: (_, item) => (
        <div className="flex gap-2">
          <button
            onClick={() => navigate(`/members/${item.id}`)}
            className="p-1.5 border-2 border-slate-900 rounded bg-white hover:bg-slate-100 transition-colors shadow-[1px_1px_0px_0px_rgba(15,23,42,1)]"
            title="Lihat Ledger Buku"
          >
            <Eye size={15} />
          </button>
          <button
            onClick={() => openEditModal(item)}
            className="p-1.5 border-2 border-slate-900 rounded bg-brand-yellow text-slate-900 hover:bg-yellow-400 transition-colors shadow-[1px_1px_0px_0px_rgba(15,23,42,1)]"
            title="Edit Data"
          >
            <Edit size={15} />
          </button>
          <button
            onClick={() => handleToggleStatus(item)}
            className={`p-1.5 border-2 border-slate-900 rounded transition-colors shadow-[1px_1px_0px_0px_rgba(15,23,42,1)] ${
              item.status === 'aktif' ? 'bg-rose-500 text-white hover:bg-rose-600' : 'bg-brand-mint text-slate-900 hover:bg-emerald-400'
            }`}
            title={item.status === 'aktif' ? 'Nonaktifkan Anggota' : 'Aktifkan Anggota'}
          >
            {item.status === 'aktif' ? <UserX size={15} /> : <UserCheck size={15} />}
          </button>
        </div>
      )
    }
  ];

  return (
    <div className="space-y-6">
      {/* Toast Notification */}
      {toast && <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />}

      {/* Header section with Memphis touch */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b-3 border-slate-900 pb-5">
        <div>
          <h2 className="text-3xl font-display font-black text-slate-900">
            Data Keanggotaan
          </h2>
          <p className="text-sm font-bold text-slate-500 mt-1">
            Kelola data registrasi, NIK, ledger simpanan, dan status keaktifan anggota.
          </p>
        </div>
        <Button onClick={openAddModal} variant="yellow">
          <UserPlus size={16} />
          <span>Tambah Anggota</span>
        </Button>
      </div>

      {/* Filtering Box */}
      <Card className="p-4">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div className="md:col-span-3 relative flex items-center">
            <Search className="absolute left-3.5 text-slate-400" size={18} />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="memphis-input w-full pl-12"
              placeholder="Cari anggota berdasarkan nama lengkap, nomor anggota (DS-XXXX), NIK, atau nomor HP..."
            />
          </div>
          <div>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="memphis-input w-full"
            >
              <option value="">Semua Status</option>
              <option value="aktif">Aktif</option>
              <option value="nonaktif">Nonaktif</option>
            </select>
          </div>
        </div>
      </Card>

      {/* Members table */}
      <DataTable
        headers={tableHeaders}
        data={data}
        loading={loading}
        emptyMessage="Tidak ada data anggota koperasi yang cocok dengan pencarian Anda."
        pagination={{
          page: pagination.page,
          totalPages: pagination.totalPages,
          onPageChange: (p) => fetchMembers(p)
        }}
      />

      {/* Modal Add/Edit Member */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="memphis-card w-full max-w-lg bg-white overflow-hidden max-h-[90vh] flex flex-col animate-in zoom-in-95 duration-200">
            {/* Modal Title Banner */}
            <div className="p-5 bg-brand-yellow border-b-3 border-slate-900 flex justify-between items-center">
              <h3 className="text-lg font-display font-black text-slate-900">
                {editingMember ? 'Edit Data Anggota' : 'Registrasi Anggota Baru'}
              </h3>
              <button 
                onClick={() => setIsModalOpen(false)}
                className="font-bold text-slate-900 hover:text-rose-600 text-sm font-display cursor-pointer"
              >
                Tutup (✖)
              </button>
            </div>

            {/* Scrollable Form Body */}
            <form onSubmit={handleSubmit(onSubmit)} className="p-6 space-y-4 overflow-y-auto flex-1">
              <FormInput
                label="Nama Lengkap"
                placeholder="Nama sesuai KTP"
                error={errors.fullName}
                {...register('fullName')}
              />

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <FormInput
                  label="Nomor NIK (KTP)"
                  placeholder="16 Digit Angka"
                  maxLength={16}
                  error={errors.nik}
                  {...register('nik')}
                />
                <FormInput
                  label="Nomor Handphone"
                  placeholder="e.g. 081234567890"
                  error={errors.phone}
                  {...register('phone')}
                />
              </div>

              <FormInput
                label="Alamat Rumah Lengkap"
                placeholder="Dusun, RT/RW, Desa, Kecamatan"
                error={errors.address}
                {...register('address')}
              />

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <FormInput
                  label="Alamat Email (Opsional)"
                  type="email"
                  placeholder="nama@email.com"
                  error={errors.email}
                  {...register('email')}
                />
                <FormInput
                  label="Tanggal Bergabung"
                  type="date"
                  error={errors.joinedDate}
                  {...register('joinedDate')}
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 border-t-2 border-dashed border-slate-200 pt-4">
                <SelectInput
                  label="Status Keaktifan"
                  options={[
                    { value: 'aktif', label: 'Aktif' },
                    { value: 'nonaktif', label: 'Nonaktif / Keluar' }
                  ]}
                  placeholder=""
                  error={errors.status}
                  {...register('status')}
                />
                <FormInput
                  label="User ID Terkait (Opsional)"
                  type="number"
                  placeholder="ID Akun Sistem"
                  error={errors.userId}
                  {...register('userId')}
                />
              </div>

              {/* Action Buttons */}
              <div className="flex gap-3 justify-end pt-4 border-t-3 border-slate-900 mt-6">
                <Button 
                  onClick={() => setIsModalOpen(false)}
                  variant="white"
                >
                  Batal
                </Button>
                <Button 
                  type="submit"
                  variant="mint"
                  loading={submitting}
                >
                  {editingMember ? 'Simpan Perubahan' : 'Daftarkan Anggota'}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default MemberList;
