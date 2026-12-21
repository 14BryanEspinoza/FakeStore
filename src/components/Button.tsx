// Interface Button Props
interface ButtonProps {
  children?: React.ReactNode;
  className?: string;
  onClick: () => void;
  hover?: boolean;
  type?: 'Button' | 'Link';
  value?: string;
}

// Component Button
export const Button = ({ children, className, onClick, hover, type, value }: ButtonProps) => {
  return (
    <button
      type='button'
      className={`hover:cursor-pointer ${type ? `${hover ? 'transition-all duration-500 hover:text-[#538fc3ae] hover:underline' : ''}` : `${hover ? 'transition-all duration-500 hover:bg-[#538fc3ae]' : ''}`} ${className}`}
      onClick={onClick}
      value={value}
    >
      {children}
    </button>
  );
};
