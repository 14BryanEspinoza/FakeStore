// Import For React Router Dom
import { NavLink } from 'react-router-dom';

// Interface Custom Link Props
interface CustomLinkProp {
  children: React.ReactNode;
  ruta: string;
  target?: string;
  className?: string;
}

// Component Custom Link
export const CustomLink = ({ children, ruta, target, className }: CustomLinkProp) => {
  return (
    <NavLink
      to={ruta}
      target={target}
      className={({ isActive }) =>
        `text-gray-600 hover:underline ${className} ${isActive ? 'font-bold' : ''}`
      }
    >
      {children}
    </NavLink>
  );
};
