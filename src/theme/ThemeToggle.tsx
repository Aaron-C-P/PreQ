import React from 'react';
import { MoonIcon, SunIcon } from '@heroicons/react/24/outline';
import { toggleTheme, useDark } from './useTheme';

const ThemeToggle: React.FC<{ className?: string }> = ({ className = '' }) => {
  const dark = useDark();
  const Icon = dark ? SunIcon : MoonIcon;
  return (
    <button type="button" onClick={toggleTheme} aria-label={dark ? 'Switch to light mode' : 'Switch to dark mode'}
      className={`h-10 w-10 grid place-items-center rounded-full hover:bg-gray-500/15 transition ${className}`}>
      <Icon className="h-5 w-5" />
    </button>
  );
};

export default ThemeToggle;
