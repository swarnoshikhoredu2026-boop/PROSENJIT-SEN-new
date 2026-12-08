import React, { useState } from 'react';
import { PortalTab, UserRole } from './types/school';

// Public Website Components (owned by public-ui)
import { SchoolHomepage } from './components/public/SchoolHomepage';
import { OnlineAdmissionModal } from './components/public/OnlineAdmissionModal';
import { PublicResultModal } from './components/public/PublicResultModal';
import {
  AuthenticatedUser,
  PortalLoginModal,
} from './components/public/PortalLoginModal';

// Admin & Operations Portal Components (owned by portal-admin)
import { PortalLayout } from './components/admin/PortalLayout';
import { DashboardOverview } from './components/admin/DashboardOverview';
import { AdmissionsManager } from './components/admin/AdmissionsManager';
import { FeesManager } from './components/admin/FeesManager';
import { LibraryManager } from './components/admin/LibraryManager';
import { AdminCmsPanel } from './components/admin/AdminCmsPanel';
import { AutomationCenter } from './components/admin/AutomationCenter';

// Academic Portal Components (owned by portal-academic)
import { StudentsView } from './components/academic/StudentsView';
import { AttendanceView } from './components/academic/AttendanceView';
import { GradingView } from './components/academic/GradingView';
import { RoutineView } from './components/academic/RoutineView';
import { StudentIdCardsView } from './components/academic/StudentIdCardsView';

const ROLE_ALLOWED_TABS: Record<UserRole, PortalTab[]> = {
  admin: [
    'dashboard',
    'admissions',
    'students',
    'attendance',
    'grading',
    'fees',
    'routine',
    'idcards',
    'library',
    'cms',
    'automation',
  ],
  teacher: ['dashboard', 'students', 'attendance', 'grading', 'routine', 'idcards', 'library'],
  student: ['grading', 'routine', 'idcards', 'fees', 'library'],
};

export function App() {
  const [viewMode, setViewMode] = useState<'public' | 'portal'>('public');
  const [authUser, setAuthUser] = useState<AuthenticatedUser | null>(null);
  const [authToken, setAuthToken] = useState<string | null>(null);
  const [hasEnvAdminPassword, setHasEnvAdminPassword] = useState(false);
  const [activeTab, setActiveTab] = useState<PortalTab>('dashboard');

  // Public Modals
  const [admissionOpen, setAdmissionOpen] = useState(false);
  const [resultOpen, setResultOpen] = useState(false);
  const [loginOpen, setLoginOpen] = useState(false);

  const handleAuthenticated = ({
    user,
    token,
    hasEnvAdminPassword: envFlag,
  }: {
    user: AuthenticatedUser;
    token: string | null;
    hasEnvAdminPassword: boolean;
  }) => {
    setAuthUser(user);
    setAuthToken(token);
    setHasEnvAdminPassword(envFlag);
    setActiveTab(user.role === 'student' ? 'routine' : 'dashboard');
    setLoginOpen(false);
    setViewMode('portal');
  };

  const handleLogout = () => {
    if (authToken) {
      fetch('/api/auth/logout', {
        method: 'POST',
        headers: { Authorization: `Bearer ${authToken}` },
      }).catch(() => {});
    }
    setAuthUser(null);
    setAuthToken(null);
    setViewMode('public');
    setActiveTab('dashboard');
  };

  const handleOpenPortalOrLogin = () => {
    if (authUser) {
      setViewMode('portal');
    } else {
      setLoginOpen(true);
    }
  };

  const currentRole: UserRole = authUser?.role ?? 'student';

  const handleSelectTab = (tab: PortalTab) => {
    if (ROLE_ALLOWED_TABS[currentRole].includes(tab)) {
      setActiveTab(tab);
    }
  };

  const renderPortalTab = () => {
    const allowed = ROLE_ALLOWED_TABS[currentRole];
    const effectiveTab = allowed.includes(activeTab) ? activeTab : allowed[0];

    switch (effectiveTab) {
      case 'dashboard':
        return <DashboardOverview onNavigate={handleSelectTab} authToken={authToken} />;
      case 'admissions':
        return <AdmissionsManager />;
      case 'students':
        return <StudentsView />;
      case 'attendance':
        return <AttendanceView authToken={authToken} />;
      case 'grading':
        return <GradingView />;
      case 'fees':
        return <FeesManager />;
      case 'routine':
        return <RoutineView />;
      case 'idcards':
        return <StudentIdCardsView />;
      case 'library':
        return <LibraryManager />;
      case 'cms':
        return <AdminCmsPanel authToken={authToken} />;
      case 'automation':
        return <AutomationCenter authToken={authToken} />;
      default:
        return <DashboardOverview onNavigate={handleSelectTab} authToken={authToken} />;
    }
  };

  if (viewMode === 'portal' && authUser) {
    return (
      <PortalLayout
        activeTab={activeTab}
        onSelectTab={handleSelectTab}
        role={authUser.role}
        authUser={authUser}
        authToken={authToken}
        hasEnvAdminPassword={hasEnvAdminPassword}
        onLogout={handleLogout}
        onBackToWebsite={() => setViewMode('public')}
      >
        {renderPortalTab()}
      </PortalLayout>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <SchoolHomepage
        onOpenAdmission={() => setAdmissionOpen(true)}
        onOpenResult={() => setResultOpen(true)}
        onOpenLogin={handleOpenPortalOrLogin}
      />

      <OnlineAdmissionModal
        isOpen={admissionOpen}
        onClose={() => setAdmissionOpen(false)}
      />

      <PublicResultModal
        isOpen={resultOpen}
        onClose={() => setResultOpen(false)}
      />

      <PortalLoginModal
        isOpen={loginOpen}
        onClose={() => setLoginOpen(false)}
        onAuthenticated={handleAuthenticated}
      />
    </div>
  );
}

export default App;
