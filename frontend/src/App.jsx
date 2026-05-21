import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './hooks/useAuth';

// Layouts
import AppLayout from './components/layout/AppLayout';

// Auth Pages
import Login from './features/auth/Login';
import Register from './features/auth/Register';

// Feature Pages
import Dashboard from './features/dashboard/Dashboard';
import MemberList from './features/members/MemberList';
import MemberDetail from './features/members/MemberDetail';
import SavingsList from './features/savings/SavingsList';
import LoanList from './features/loans/LoanList';
import LoanApplicationForm from './features/loans/LoanApplicationForm';
import LoanDetail from './features/loans/LoanDetail';
import InstallmentsList from './features/installments/InstallmentsList';
import ShuDistribution from './features/shu/ShuDistribution';
import Reports from './features/reports/Reports';
import Settings from './features/settings/Settings';
import LandingPage from './features/landing/LandingPage';

function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Routes>
          <Route path="/" element={<LandingPage />} />

          {/* Public Auth Routes */}
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />

          {/* Protected App Routes — All nested under AppLayout */}
          <Route element={<AppLayout />}>
            {/* Default redirect to dashboard */}
            <Route path="/dashboard" element={<Dashboard />} />

            {/* Member Management */}
            <Route path="/members" element={<MemberList />} />
            <Route path="/members/:id" element={<MemberDetail />} />

            {/* Savings */}
            <Route path="/savings" element={<SavingsList />} />

            {/* Loans */}
            <Route path="/loans" element={<LoanList />} />
            <Route path="/loans/apply" element={<LoanApplicationForm />} />
            <Route path="/loans/:id" element={<LoanDetail />} />

            {/* Installments */}
            <Route path="/installments" element={<InstallmentsList />} />

            {/* SHU */}
            <Route path="/shu" element={<ShuDistribution />} />

            {/* Reports */}
            <Route path="/reports" element={<Reports />} />

            {/* Settings */}
            <Route path="/settings" element={<Settings />} />

            {/* Catch-All Redirect */}
            <Route path="*" element={<Navigate to="/dashboard" replace />} />
          </Route>
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  );
}

export default App;
