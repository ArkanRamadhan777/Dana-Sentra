import React, { useState, useEffect } from 'react';
import { api } from '../../services/api';
import Card from '../../components/ui/Card';
import Button from '../../components/ui/Button';
import LoadingState from '../../components/ui/LoadingState';
import ErrorState from '../../components/ui/ErrorState';
import Toast from '../../components/ui/Toast';
import { Settings as SettingsIcon, Save, RefreshCw } from 'lucide-react';

const SETTING_GROUPS = [
  {
    title: 'Batas Pinjaman',
    keys: [
      { key: 'min_member_months_for_loan', label: 'Minimum Masa Keanggotaan (Bulan)', type: 'number', hint: 'Jumlah bulan minimum sejak tanggal bergabung sebelum anggota dapat mengajukan pinjaman.' },
      { key: 'loan_use_fixed_limit', label: 'Gunakan Batas Tetap?', type: 'select', options: [{ value: '0', label: 'Tidak (Gunakan Multiplier Simpanan)' }, { value: '1', label: 'Ya (Gunakan Nilai Tetap)' }], hint: 'Jika "Ya", batas pinjaman maksimal menggunakan nilai tetap. Jika "Tidak", dikalikan jumlah simpanan anggota.' },
      { key: 'loan_multiplier', label: 'Multiplier Simpanan', type: 'number', hint: 'Pengali dari jumlah Simpanan Pokok + Wajib untuk menentukan batas pinjaman (contoh: 3 = 3× simpanan).' },
      { key: 'loan_max_fixed_limit', label: 'Batas Pinjaman Tetap (Rp)', type: 'number', hint: 'Nilai maksimal pinjaman jika opsi batas tetap diaktifkan.' },
    ]
  },
  {
    title: 'Denda Keterlambatan',
    keys: [
      { key: 'penalty_use_percent', label: 'Hitung Denda Berdasarkan?', type: 'select', options: [{ value: '0', label: 'Nominal Tetap per Hari' }, { value: '1', label: 'Persentase per Bulan (% dari angsuran)' }], hint: 'Pilih metode penghitungan denda keterlambatan.' },
      { key: 'penalty_rate_per_day', label: 'Tarif Denda per Hari (Rp)', type: 'number', hint: 'Jumlah denda per hari jika opsi nominal tetap digunakan.' },
      { key: 'penalty_rate_percent_monthly', label: 'Tarif Denda Bulanan (%)', type: 'number', hint: 'Persentase dari total angsuran per bulan keterlambatan (contoh: 0.01 = 1%).' },
    ]
  },
  {
    title: 'Pelunasan Dipercepat',
    keys: [
      { key: 'early_settlement_penalty_percent', label: 'Denda Pelunasan Awal (%)', type: 'number', hint: 'Persentase dari sisa pokok yang dikenakan sebagai biaya pelunasan dipercepat (contoh: 0.01 = 1%).' },
      { key: 'early_settlement_charge_interest', label: 'Kenakan Bunga Sisa Tenor?', type: 'select', options: [{ value: '0', label: 'Tidak (Bunga sisa dibebaskan)' }, { value: '1', label: 'Ya (Bunga sisa tetap ditagih)' }], hint: 'Tentukan apakah bunga yang belum jatuh tempo tetap dibebankan saat pelunasan dipercepat.' },
    ]
  },
];

export const Settings = () => {
  const [settings, setSettings] = useState({});
  const [localSettings, setLocalSettings] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState(null);
  const [hasChanges, setHasChanges] = useState(false);

  const showToast = (msg, type = 'success') => setToast({ message: msg, type });

  const fetchSettings = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await api.get('/settings');
      if (res.status === 'success') {
        setSettings(res.data.config);
        setLocalSettings({ ...res.data.config });
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSettings();
  }, []);

  const handleChange = (key, value) => {
    const next = { ...localSettings, [key]: value };
    setLocalSettings(next);
    const changed = Object.keys(next).some(k => next[k] !== settings[k]);
    setHasChanges(changed);
  };

  const handleReset = () => {
    setLocalSettings({ ...settings });
    setHasChanges(false);
  };

  const handleSave = async () => {
    // Only send changed keys
    const changedKeys = {};
    Object.keys(localSettings).forEach(k => {
      if (localSettings[k] !== settings[k]) changedKeys[k] = localSettings[k];
    });
    if (Object.keys(changedKeys).length === 0) return showToast('Tidak ada perubahan yang perlu disimpan', 'error');

    setSaving(true);
    try {
      const res = await api.put('/settings', changedKeys);
      if (res.status === 'success') {
        showToast(res.message);
        setSettings({ ...localSettings });
        setHasChanges(false);
      }
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <LoadingState message="Memuat konfigurasi koperasi..." />;
  if (error) return <ErrorState message={error} onRetry={fetchSettings} />;

  return (
    <div className="space-y-6">
      {toast && <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />}

      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b-3 border-slate-900 pb-5">
        <div>
          <h2 className="text-3xl font-display font-black text-slate-900">Pengaturan Sistem</h2>
          <p className="text-sm font-bold text-slate-500 mt-1">
            Konfigurasi parameter operasional koperasi: batas pinjaman, denda, dan aturan pelunasan.
          </p>
        </div>
        {hasChanges && (
          <div className="flex gap-3">
            <Button variant="white" onClick={handleReset}>
              <RefreshCw size={15} />
              Reset
            </Button>
            <Button variant="mint" onClick={handleSave} loading={saving}>
              <Save size={15} />
              Simpan Perubahan
            </Button>
          </div>
        )}
      </div>

      {/* Changed notification */}
      {hasChanges && (
        <div className="p-4 border-2 border-slate-900 bg-brand-yellow rounded-lg flex items-center gap-3 shadow-[3px_3px_0px_0px_#0F172A] animate-in fade-in duration-300">
          <SettingsIcon size={18} className="text-slate-900 shrink-0" />
          <p className="text-sm font-bold text-slate-900">
            Ada perubahan yang belum disimpan. Klik <strong>"Simpan Perubahan"</strong> untuk menerapkan ke sistem.
          </p>
        </div>
      )}

      {/* Settings Groups */}
      <div className="space-y-6">
        {SETTING_GROUPS.map(group => (
          <Card key={group.title} title={group.title}>
            <div className="space-y-5">
              {group.keys.map(({ key, label, type, hint, options }) => (
                <div key={key} className="grid grid-cols-1 lg:grid-cols-3 gap-3 items-start py-3 border-b-2 border-dashed border-slate-100 last:border-0">
                  <div className="lg:col-span-1">
                    <label className="font-display font-bold text-slate-800 text-sm">{label}</label>
                    {hint && <p className="text-xs font-bold text-slate-400 mt-1 leading-relaxed">{hint}</p>}
                  </div>
                  <div className="lg:col-span-2">
                    {type === 'select' ? (
                      <select
                        value={localSettings[key] || ''}
                        onChange={e => handleChange(key, e.target.value)}
                        className="memphis-input w-full"
                      >
                        {options.map(opt => (
                          <option key={opt.value} value={opt.value}>{opt.label}</option>
                        ))}
                      </select>
                    ) : (
                      <div className="flex items-center gap-3">
                        <input
                          type="number"
                          step="any"
                          value={localSettings[key] || ''}
                          onChange={e => handleChange(key, e.target.value)}
                          className={`memphis-input flex-1 font-display font-black ${
                            localSettings[key] !== settings[key] ? 'border-brand-mint shadow-[3px_3px_0px_0px_#34D399]' : ''
                          }`}
                        />
                        {localSettings[key] !== settings[key] && (
                          <span className="text-xs font-bold text-brand-mint whitespace-nowrap">
                            ← diubah
                          </span>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </Card>
        ))}
      </div>

      {/* Save Button (bottom) */}
      <div className="flex justify-end gap-3 pt-2">
        {hasChanges && (
          <>
            <Button variant="white" onClick={handleReset}>
              <RefreshCw size={15} />
              Reset Semua
            </Button>
            <Button variant="navy" onClick={handleSave} loading={saving}>
              <Save size={15} />
              Simpan Semua Perubahan
            </Button>
          </>
        )}
        {!hasChanges && (
          <p className="text-sm font-bold text-slate-400 italic py-2">
            ✓ Semua konfigurasi sudah tersimpan.
          </p>
        )}
      </div>
    </div>
  );
};

export default Settings;
