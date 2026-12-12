import { useEffect, useState } from 'react';
import { Navbar } from './components/Navbar';
import { HeroSection } from './components/HeroSection';
import { FeaturesSection } from './components/FeaturesSection';
import { HowItWorksSection } from './components/HowItWorksSection';
import { CtaAndFooter } from './components/CtaAndFooter';
import { ApplicationStudio } from './components/ApplicationStudio';
import { AuthModal } from './components/AuthModal';
import { LegalModal } from './components/LegalModal';
import { ApplicationRecord, UploadedResumeFile, UserAccount } from './types';
import { triggerWebhookEvent } from './utils/webhook';

const STORAGE_USER_KEY = 'careerai_user_v1';
const STORAGE_HISTORY_KEY = 'careerai_history_v1';

export default function App() {
  const [activeView, setActiveView] = useState<'landing' | 'studio'>('landing');
  const [selectedFeature, setSelectedFeature] = useState<string | null>(null);
  const [user, setUser] = useState<UserAccount | null>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_USER_KEY);
      return saved ? (JSON.parse(saved) as UserAccount) : null;
    } catch {
      return null;
    }
  });

  const [history, setHistory] = useState<ApplicationRecord[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_HISTORY_KEY);
      return saved ? (JSON.parse(saved) as ApplicationRecord[]) : [];
    } catch {
      return [];
    }
  });

  // Hero interactive preview state (flows straight into Studio)
  const [previewEmail, setPreviewEmail] = useState('you@example.com');
  const [previewJobDesc, setPreviewJobDesc] = useState(
    "Senior Product Designer — we're looking for someone to lead..."
  );
  const [previewFile, setPreviewFile] = useState<UploadedResumeFile | null>(null);

  const [isAuthOpen, setIsAuthOpen] = useState(false);
  const [legalType, setLegalType] = useState<'privacy' | 'terms' | null>(null);

  useEffect(() => {
    try {
      if (user) {
        localStorage.setItem(STORAGE_USER_KEY, JSON.stringify(user));
      } else {
        localStorage.removeItem(STORAGE_USER_KEY);
      }
    } catch {
      // Ignore storage quota errors
    }
  }, [user]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_HISTORY_KEY, JSON.stringify(history));
    } catch {
      // Ignore storage quota errors
    }
  }, [history]);

  const scrollToSection = (sectionId?: string) => {
    setActiveView('landing');
    if (!sectionId) {
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    setTimeout(() => {
      const el = document.getElementById(sectionId);
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    }, 40);
  };

  const openStudio = (
    featureName?: string,
    section = 'studio',
    shouldTriggerWebhook = false
  ) => {
    if (featureName) {
      setSelectedFeature(featureName);
      if (shouldTriggerWebhook) {
        void triggerWebhookEvent({
          event: 'feature_clicked',
          feature: featureName,
          section,
          email:
            user?.email ||
            (previewEmail && previewEmail !== 'you@example.com'
              ? previewEmail
              : ''),
        });
      }
    }
    setActiveView('studio');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSaveRecord = (record: ApplicationRecord) => {
    setHistory((prev) => [record, ...prev]);
  };

  const handleDeleteRecord = (id: string) => {
    setHistory((prev) => prev.filter((item) => item.id !== id));
  };

  const handleUpdateRecord = (updated: ApplicationRecord) => {
    setHistory((prev) =>
      prev.map((item) => (item.id === updated.id ? updated : item))
    );
  };

  const visibleHistory = user
    ? history.filter(
        (item) => item.ownerEmail === null || item.ownerEmail === user.email
      )
    : history.filter((item) => item.ownerEmail === null);

  const studioInitialEmail =
    previewEmail && previewEmail !== 'you@example.com' ? previewEmail : '';
  const studioInitialJob =
    previewJobDesc &&
    previewJobDesc !==
      "Senior Product Designer — we're looking for someone to lead..."
      ? previewJobDesc
      : '';

  return (
    <div className="min-h-screen flex flex-col bg-[#0A0807] text-[#F5F3F0]">
      <Navbar
        activeView={activeView}
        user={user}
        historyCount={visibleHistory.length}
        onNavigateLanding={scrollToSection}
        onOpenStudio={() => openStudio('Navbar Get Started', 'navbar', false)}
        onOpenLogin={() => setIsAuthOpen(true)}
        onLogout={() => setUser(null)}
      />

      {activeView === 'landing' ? (
        <main className="flex-1">
          <HeroSection
            previewEmail={previewEmail}
            previewJobDesc={previewJobDesc}
            previewFileName={previewFile?.fileName ?? 'resume.pdf'}
            previewFileSizeKb={previewFile?.fileSizeKb ?? 182}
            onChangePreviewEmail={setPreviewEmail}
            onChangePreviewJobDesc={setPreviewJobDesc}
            onSelectPreviewFile={setPreviewFile}
            onLaunchStudio={(feature) =>
              openStudio(
                feature,
                'hero',
                feature === 'Hero Generate Application'
              )
            }
            onScrollToHowItWorks={() => scrollToSection('how-it-works')}
          />

          <FeaturesSection
            onOpenStudio={(featureTitle) =>
              openStudio(featureTitle, 'features', true)
            }
          />

          <HowItWorksSection
            onOpenStudio={(stepTitle) =>
              openStudio(stepTitle, 'how-it-works', true)
            }
          />

          <CtaAndFooter
            onOpenStudio={(featureTitle) =>
              openStudio(featureTitle, 'cta-banner', false)
            }
            onNavigateFeatures={() => scrollToSection('features')}
            onOpenLogin={() => setIsAuthOpen(true)}
            onOpenLegal={(type) => setLegalType(type)}
          />
        </main>
      ) : (
        <ApplicationStudio
          user={user}
          selectedFeature={selectedFeature}
          initialEmail={studioInitialEmail}
          initialJobDescription={studioInitialJob}
          initialUploadedFile={previewFile}
          history={visibleHistory}
          onBackToLanding={() => scrollToSection('home')}
          onSaveRecord={handleSaveRecord}
          onDeleteRecord={handleDeleteRecord}
          onUpdateRecord={handleUpdateRecord}
          onOpenLogin={() => setIsAuthOpen(true)}
        />
      )}

      <AuthModal
        isOpen={isAuthOpen}
        onClose={() => setIsAuthOpen(false)}
        onSuccess={(account) => setUser(account)}
      />

      <LegalModal type={legalType} onClose={() => setLegalType(null)} />
    </div>
  );
}
