import { COMMERCIAL_ENTITIES, SOCIETY_CODES } from '../utils/types';
import styles from './Sidebar.module.css';
import laredouteLogo from '../assets/laredoute-logo.png';

type ActiveSection = 'home' | 'parcel-split' | 'missing-items';

interface Props {
  activeSection: ActiveSection;
  onNavigate: (section: ActiveSection) => void;
  commercialEntity: string;
  onCommercialEntityChange: (value: string) => void;
  societyCode: string;
  onSocietyCodeChange: (value: string) => void;
  isDarkMode: boolean;
  onThemeToggle: () => void;
}

export default function Sidebar({
  activeSection,
  onNavigate,
  commercialEntity,
  onCommercialEntityChange,
  societyCode,
  onSocietyCodeChange,
  isDarkMode,
  onThemeToggle,
}: Props) {
  return (
    <aside className={styles.sidebar}>
      <div className={styles.brand}>
        <img src={laredouteLogo} alt="La Redoute" className={styles.logo} />
        <span className={styles.brandName}>Parcel Management Tool</span>
      </div>

      <div className={styles.contextBlock}>
        <div className={styles.contextField}>
          <label className={styles.contextLabel} htmlFor="sidebar-entity">
            Commercial Entity
          </label>
          <select
            id="sidebar-entity"
            className={styles.contextSelect}
            value={commercialEntity}
            onChange={(e) => onCommercialEntityChange(e.target.value)}
          >
            <option value="">-- Select --</option>
            {COMMERCIAL_ENTITIES.map((ce) => (
              <option key={ce} value={ce}>
                {ce}
              </option>
            ))}
          </select>
        </div>

        <div className={styles.contextField}>
          <label className={styles.contextLabel} htmlFor="sidebar-society">
            Society Code
          </label>
          <select
            id="sidebar-society"
            className={styles.contextSelect}
            value={societyCode}
            onChange={(e) => onSocietyCodeChange(e.target.value)}
          >
            {SOCIETY_CODES.map((sc) => (
              <option key={sc} value={sc}>
                {sc}
              </option>
            ))}
          </select>
        </div>
      </div>

      <nav className={styles.nav}>
        <button
          className={`${styles.navItem} ${activeSection === 'home' ? styles.active : ''}`}
          onClick={() => onNavigate('home')}
        >
          Home
        </button>
        <button
          className={`${styles.navItem} ${activeSection === 'parcel-split' ? styles.active : ''}`}
          onClick={() => onNavigate('parcel-split')}
        >
          Parcel Split
        </button>
        <button
          className={`${styles.navItem} ${activeSection === 'missing-items' ? styles.active : ''}`}
          onClick={() => onNavigate('missing-items')}
        >
          Missing Items
        </button>
      </nav>

      <div className={styles.themeToggle}>
        <button className={styles.themeBtn} onClick={onThemeToggle}>
          {isDarkMode ? 'Light mode' : 'Dark mode'}
        </button>
      </div>
    </aside>
  );
}
