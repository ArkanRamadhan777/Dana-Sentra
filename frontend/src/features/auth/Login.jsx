import React, { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { useNavigate, useLocation, Link } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import FormInput from '../../components/forms/FormInput';
import PasswordInput from '../../components/forms/PasswordInput';
import Button from '../../components/ui/Button';
import BrandLogo from '../../components/layout/BrandLogo';

const loginSchema = z.object({
  email: z.string().min(1, 'Email harus diisi').email('Format email tidak valid'),
  password: z.string().min(6, 'Password minimal 6 karakter'),
});

export const Login = () => {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [errorMsg, setErrorMsg] = useState('');
  const [loading, setLoading] = useState(false);

  // Get redirect url from query params if available
  const searchParams = new URLSearchParams(location.search);
  const redirect = searchParams.get('redirect') || '/dashboard';
  const wasExpired = searchParams.get('expired') === 'true';

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      email: '',
      password: '',
    },
  });

  const onSubmit = async (data) => {
    setLoading(true);
    setErrorMsg('');
    try {
      await login(data.email, data.password);
      navigate(redirect, { replace: true });
    } catch (err) {
      setErrorMsg(err.message || 'Email atau password salah');
    } finally {
      setLoading(false);
    }
  };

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
              Selamat Datang Kembali
            </h2>
            <p className="text-xs font-bold text-slate-500">
              Masuk ke akun Koperasi Dana Sentra Anda
            </p>
          </div>

          {wasExpired && (
            <div className="p-3 border-2 border-slate-900 bg-brand-yellow text-slate-900 rounded-lg text-xs font-bold shadow-[2px_2px_0px_0px_#0F172A]">
              Sesi masuk Anda telah berakhir. Silakan masuk kembali.
            </div>
          )}

          {errorMsg && (
            <div className="p-3 border-2 border-rose-900 bg-rose-50 text-rose-700 rounded-lg text-xs font-bold shadow-[2px_2px_0px_0px_#EF4444]">
              {errorMsg}
            </div>
          )}

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <FormInput
              label="Alamat Email"
              type="email"
              placeholder="nama@danasentra.com"
              error={errors.email}
              {...register('email')}
            />

            <PasswordInput
              label="Kata Sandi"
              placeholder="********"
              error={errors.password}
              {...register('password')}
            />

            <div className="pt-2">
              <Button
                type="submit"
                variant="yellow"
                className="w-full justify-center"
                loading={loading}
              >
                Masuk Sekarang
              </Button>
            </div>
          </form>
        </div>

        {/* Bottom register reference */}
        <div className="text-center mt-6">
          <p className="text-sm font-bold text-slate-600">
            Belum terdaftar?{' '}
            <Link
              to="/register"
              className="text-slate-900 hover:text-brand-mint font-display font-black underline decoration-slate-900 decoration-2 underline-offset-4 transition-colors"
            >
              Ajukan Keanggotaan
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
};

export default Login;
