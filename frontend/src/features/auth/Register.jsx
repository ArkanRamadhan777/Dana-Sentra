import React, { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import FormInput from '../../components/forms/FormInput';
import PasswordInput from '../../components/forms/PasswordInput';
import SelectInput from '../../components/forms/SelectInput';
import Button from '../../components/ui/Button';
import BrandLogo from '../../components/layout/BrandLogo';

const registerSchema = z
  .object({
    name: z.string().min(1, 'Nama lengkap wajib diisi'),
    email: z.string().min(1, 'Email wajib diisi').email('Format email tidak valid'),
    password: z.string().min(8, 'Password minimal 8 karakter'),
    confirmPassword: z.string().min(8, 'Konfirmasi password wajib diisi'),
    role: z.enum(['admin', 'pengurus', 'bendahara', 'anggota']).default('anggota'),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: 'Konfirmasi password tidak cocok',
    path: ['confirmPassword'],
  });

export const Register = () => {
  const { register: registerAuth } = useAuth();
  const navigate = useNavigate();
  const [errorMsg, setErrorMsg] = useState('');
  const [loading, setLoading] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      name: '',
      email: '',
      password: '',
      confirmPassword: '',
      role: 'anggota',
    },
  });

  const onSubmit = async (data) => {
    setLoading(true);
    setErrorMsg('');
    try {
      await registerAuth(
        data.name,
        data.email,
        data.password,
        data.confirmPassword,
        data.role
      );
      navigate('/dashboard', { replace: true });
    } catch (err) {
      setErrorMsg(err.message || 'Gagal mendaftarkan akun');
    } finally {
      setLoading(false);
    }
  };

  const roleOptions = [
    { value: 'anggota', label: 'Anggota Koperasi (Warga)' },
    { value: 'bendahara', label: 'Bendahara Koperasi' },
    { value: 'pengurus', label: 'Pengurus Koperasi' },
    { value: 'admin', label: 'Administrator Sistem' },
  ];

  return (
    <div className="min-h-dvh bg-slate-50 flex flex-col items-center justify-center p-4 memphis-grid-bg overflow-y-auto no-visible-scrollbar">
      <div className="w-full max-w-md">
        {/* Brand Header inside Login */}
        <div className="flex justify-center items-center gap-3.5 mb-8">
          <BrandLogo className="w-12 h-12 rounded-lg bg-white border-2 border-slate-900 shadow-[3px_3px_0px_0px_#FACC15] p-1" />
          <h1 className="font-display font-black text-3xl text-slate-900 tracking-tight">
            Dana Sentra
          </h1>
        </div>

        {/* Floating Memphis Card */}
        <div className="memphis-card bg-white p-8 space-y-6">
          <div className="space-y-1.5 border-b-2 border-slate-200 pb-4">
            <h2 className="text-xl font-display font-black text-slate-900">
              Registrasi Akun Baru
            </h2>
            <p className="text-xs font-bold text-slate-500">
              Daftarkan diri Anda untuk mengakses Koperasi Dana Sentra
            </p>
          </div>

          {errorMsg && (
            <div className="p-3 border-2 border-rose-900 bg-rose-50 text-rose-700 rounded-lg text-xs font-bold shadow-[2px_2px_0px_0px_#EF4444]">
              {errorMsg}
            </div>
          )}

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <FormInput
              label="Nama Lengkap"
              type="text"
              placeholder="Nama Lengkap Sesuai KTP"
              error={errors.name}
              {...register('name')}
            />

            <FormInput
              label="Alamat Email"
              type="email"
              placeholder="contoh@gmail.com"
              error={errors.email}
              {...register('email')}
            />

            <SelectInput
              label="Peran Akun"
              options={roleOptions}
              error={errors.role}
              {...register('role')}
            />

            <PasswordInput
              label="Kata Sandi"
              placeholder="Minimal 8 karakter"
              error={errors.password}
              {...register('password')}
            />

            <PasswordInput
              label="Konfirmasi Kata Sandi"
              placeholder="Ulangi kata sandi"
              error={errors.confirmPassword}
              {...register('confirmPassword')}
            />

            <div className="pt-2">
              <Button
                type="submit"
                variant="mint"
                className="w-full justify-center"
                loading={loading}
              >
                Buat Akun Sekarang
              </Button>
            </div>
          </form>
        </div>

        {/* Bottom login reference */}
        <div className="text-center mt-6">
          <p className="text-sm font-bold text-slate-600">
            Sudah punya akun?{' '}
            <Link
              to="/login"
              className="text-slate-900 hover:text-brand-yellow font-display font-black underline decoration-slate-900 decoration-2 underline-offset-4 transition-colors"
            >
              Masuk di sini
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
};

export default Register;
