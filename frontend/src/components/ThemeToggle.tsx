import { useEffect, useState } from 'react';
import { flushSync } from 'react-dom';
import { Moon, Sun } from 'lucide-react';
import { Button } from '@/components/ui/button';
export function ThemeToggle() {
  const [dark, setDark] = useState(() => localStorage.getItem('smartedu.theme.graphite') === 'dark');
  useEffect(() => { document.documentElement.classList.toggle('dark', dark); localStorage.setItem('smartedu.theme.graphite', dark ? 'dark' : 'light'); }, [dark]);
  function toggleTheme() {
    const nextDark = !dark;
    if (!document.startViewTransition || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setDark(nextDark);
      return;
    }
    const root = document.documentElement;
    if (root.hasAttribute('data-theme-transition')) return;

    root.setAttribute('data-theme-transition', '');
    const transition = document.startViewTransition(() => {
      flushSync(() => setDark(nextDark));
    });
    const finish = () => root.removeAttribute('data-theme-transition');
    void transition.finished.then(finish, finish);
  }

  return <Button variant="ghost" size="icon" aria-label={dark ? 'Светлая тема' : 'Тёмная тема'} onClick={toggleTheme}>{dark ? <Sun/> : <Moon/>}</Button>;
}
