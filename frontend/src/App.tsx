import React, { useState } from 'react';
import { AuthProvider, useAuth } from './context/AuthContext';
import { LandingPage } from './components/LandingPage';
import { CoderAuthPage } from './components/CoderAuthPage';
import { SubmitterAuthPage } from './components/SubmitterAuthPage';
import { Navbar } from './components/Navbar';
import { DoctorStaffWorkspace } from './components/DoctorStaffWorkspace';
import { CoderWorkspace } from './components/CoderWorkspace';

const MainApp: React.FC = () => {
  const { user, selectedRoleForAuth, setSelectedRoleForAuth } = useAuth();
  const [currentTab, setCurrentTab] = useState<string>('default');

  // If user is not authenticated: Show Landing Page or Dedicated Auth Page
  if (!user) {
    if (selectedRoleForAuth === 'CODER') {
      return <CoderAuthPage onBack={() => setSelectedRoleForAuth(null)} />;
    }
    if (selectedRoleForAuth === 'SUBMITTER') {
      return <SubmitterAuthPage onBack={() => setSelectedRoleForAuth(null)} />;
    }
    return <LandingPage onSelectRole={(role) => setSelectedRoleForAuth(role)} />;
  }

  // Active workspace by role (Only Coder or Doctor/Staff)
  const renderWorkspace = () => {
    switch (user.role) {
      case 'DOCTOR':
      case 'STAFF':
        return (
          <DoctorStaffWorkspace
            activeTab={currentTab === 'default' ? 'reports' : currentTab}
            onTabChange={setCurrentTab}
          />
        );
      case 'CODER':
        return <CoderWorkspace />;
      default:
        return (
          <DoctorStaffWorkspace
            activeTab={currentTab === 'default' ? 'reports' : currentTab}
            onTabChange={setCurrentTab}
          />
        );
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-800 flex flex-col">
      <Navbar
        currentTab={currentTab}
        onTabChange={setCurrentTab}
        onOpenAudit={() => {}}
      />

      <main className="flex-1">
        {renderWorkspace()}
      </main>
    </div>
  );
};

export default function App() {
  return (
    <AuthProvider>
      <MainApp />
    </AuthProvider>
  );
}
