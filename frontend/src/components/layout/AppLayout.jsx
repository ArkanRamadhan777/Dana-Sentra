import React, { useEffect, useState } from 'react';
import { Outlet, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import Sidebar from './Sidebar';
import Navbar from './Navbar';
import Footer from './Footer';
import LoadingState from '../ui/LoadingState';

export const AppLayout = () => {
  const { isAuthenticated, loading } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  useEffect(() => {
    // If auth state resolved and user is not authenticated, bounce to /login
    if (!loading && !isAuthenticated) {
      navigate(`/login?redirect=${encodeURIComponent(location.pathname)}`, { replace: true });
    }
  }, [isAuthenticated, loading, navigate, location]);

  useEffect(() => {
    setSidebarOpen(false);
  }, [location.pathname]);

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center memphis-grid-bg">
        <div className="memphis-card p-8 bg-white max-w-sm w-full text-center">
          <LoadingState message="Memverifikasi sesi masuk..." />
        </div>
      </div>
    );
  }

  // Double check that we don't render layout if not authenticated
  if (!isAuthenticated) return null;

  return (
    <div className="flex h-dvh w-screen overflow-hidden bg-slate-50 text-slate-900 memphis-grid-bg">
      {/* Sidebar Navigation */}
      <Sidebar isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} />

      {/* Main Workspace Frame */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        {/* Top Header */}
        <Navbar onMenuClick={() => setSidebarOpen(true)} />

        {/* Scrollable Context Box */}
        <main className="flex-1 overflow-y-auto no-visible-scrollbar p-4 sm:p-6 lg:p-8 relative">
          <div className="max-w-7xl mx-auto space-y-6 lg:space-y-8 animate-in fade-in slide-in-from-top-4 duration-300">
            <Outlet />
          </div>
        </main>

        {/* Brand footer signature */}
        <Footer />
      </div>
    </div>
  );
};
export default AppLayout;
