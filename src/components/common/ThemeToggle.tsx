import { Toggle } from '@base-ui/react/toggle';
import { Moon, Sun } from 'lucide-react';
import { useState } from 'react';

/** Light/dark switch. One key everywhere: projectbridge-theme. */
export function ThemeToggle() {
  const [theme, setTheme] = useState<'light' | 'dark'>(() =>
    typeof document !== 'undefined' &&
    document.documentElement.dataset.theme === 'dark'
      ? 'dark'
      : 'light'
  );

  const handlePressed = (pressed: boolean) => {
    const next = pressed ? 'dark' : 'light';
    setTheme(next);
    document.documentElement.dataset.theme = next;
    try {
      window.localStorage.setItem('projectbridge-theme', next);
    } catch {
      /* storage unavailable; theme still applies for this session */
    }
  };

  return (
    <Toggle
      pressed={theme === 'dark'}
      onPressedChange={handlePressed}
      aria-label={
        theme === 'dark'
          ? 'Lights on: switch to light theme'
          : 'Lights off: switch to dark theme'
      }
      className="inline-flex min-h-11 shrink-0 items-center gap-2 rounded-full border border-[var(--line-strong)] px-3.5 text-sm font-medium text-[var(--ink)] transition-colors duration-150 hover:bg-[var(--ground-2)]"
    >
      {theme === 'dark' ? (
        <Sun className="h-5 w-5" aria-hidden="true" />
      ) : (
        <Moon className="h-5 w-5" aria-hidden="true" />
      )}
      <span className="hidden sm:inline">
        {theme === 'dark' ? 'Lights on' : 'Lights off'}
      </span>
    </Toggle>
  );
}
