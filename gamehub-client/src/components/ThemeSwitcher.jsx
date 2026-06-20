import { useTheme } from '../context/ThemeContext';
import './ThemeSwitcher.css';

const THEMES = [
  { id: 'dark', label: 'Dark', color: '#1a1a2e' },
  { id: 'ocean', label: 'Ocean', color: '#3b82f6' },
  { id: 'pink', label: 'Pink', color: '#ffb6c1' },
  { id: 'red', label: 'Red', color: '#dc143c' },
];

export default function ThemeSwitcher() {
  const { theme, setTheme } = useTheme();

  const handleThemeChange = (newTheme) => {
    setTheme(newTheme);
  };

  return (
    <div className="theme-switcher">
      <span className="theme-switcher-label">Theme</span>
      <div className="theme-swatches">
        {THEMES.map(t => (
          <button
            key={t.id}
            className={`theme-swatch ${theme === t.id ? 'theme-swatch--active' : ''}`}
            onClick={() => handleThemeChange(t.id)}
            aria-label={`${t.label} theme`}
            title={t.label}
          >
            <span className="theme-swatch-color" style={{ backgroundColor: t.color }} />
            <span className="theme-swatch-name">{t.label}</span>
          </button>
        ))}
      </div>
    </div>
  );
}
