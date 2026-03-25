import { useState, useCallback, useEffect, lazy, Suspense } from 'react';
import Sidebar from './components/Sidebar';
import HomePage from './components/HomePage';
import styles from './App.module.css';

const ParcelSplitScreen = lazy(() => import('./components/ParcelSplitScreen'));
const MissingItemsScreen = lazy(() => import('./components/MissingItemsScreen'));

type ActiveSection = 'home' | 'parcel-split' | 'missing-items';

export default function App() {
  const [activeSection, setActiveSection] = useState<ActiveSection>('home');
  const [commercialEntity, setCommercialEntity] = useState('');
  const [societyCode, setSocietyCode] = useState('1');
  const [isDarkMode, setIsDarkMode] = useState(() => localStorage.getItem('theme') === 'dark');

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', isDarkMode ? 'dark' : 'light');
    localStorage.setItem('theme', isDarkMode ? 'dark' : 'light');
  }, [isDarkMode]);

  const handleNavigate = useCallback((section: ActiveSection) => {
    setActiveSection(section);
  }, []);

  return (
    <div className={styles.app}>
      <Sidebar
        activeSection={activeSection}
        onNavigate={handleNavigate}
        commercialEntity={commercialEntity}
        onCommercialEntityChange={setCommercialEntity}
        societyCode={societyCode}
        onSocietyCodeChange={setSocietyCode}
        isDarkMode={isDarkMode}
        onThemeToggle={() => setIsDarkMode(p => !p)}
      />
      <main className={styles.main}>
        {activeSection === 'home' && (
          <HomePage onNavigate={handleNavigate} />
        )}
        <Suspense fallback={null}>
          {activeSection === 'parcel-split' && (
            <ParcelSplitScreen
              commercialEntity={commercialEntity}
              societyCode={societyCode}
            />
          )}
          {activeSection === 'missing-items' && (
            <MissingItemsScreen
              commercialEntity={commercialEntity}
              societyCode={societyCode}
            />
          )}
        </Suspense>
      </main>
    </div>
  );
}
