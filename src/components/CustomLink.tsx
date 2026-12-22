import type { ReactNode } from 'react';
import { NavLink } from 'react-router-dom';

interface CustomLinkProps {
  to: string;
  children: ReactNode;
  className?: string;
  end?: boolean;
  onClick?: () => void;
}

const linkBase =
  'inline-flex min-h-11 items-center rounded-full px-4 text-sm font-medium transition-colors duration-200';

export const CustomLink = ({ to, children, className, end, onClick }: CustomLinkProps) => {
  return (
    <NavLink
      to={to}
      end={end}
      onClick={onClick}
      className={({ isActive }) =>
        [
          linkBase,
          isActive
            ? 'bg-accent-subtle font-semibold text-accent-text'
            : 'text-muted hover:bg-surface-muted hover:text-foreground',
          className,
        ]
          .filter(Boolean)
          .join(' ')
      }
    >
      {children}
    </NavLink>
  );
};
