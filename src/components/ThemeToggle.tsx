import { LuMoon, LuSun } from 'react-icons/lu';
import { useTheme } from '../hooks/useTheme';
import { Button } from './Button';

export const ThemeToggle = () => {
  const { theme, toggleTheme } = useTheme();
  const isDark = theme === 'dark';
  const label = isDark ? 'Cambiar a tema claro' : 'Cambiar a tema oscuro';

  return (
    <Button variant='icon' onClick={toggleTheme} aria-label={label} title={label}>
      {isDark ? (
        <LuSun aria-hidden='true' className='size-5' />
      ) : (
        <LuMoon aria-hidden='true' className='size-5' />
      )}
    </Button>
  );
};
