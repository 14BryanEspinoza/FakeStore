// Interface Button Props
interface ButtonProps {
  children?: React.ReactNode,
  className?: string,
  onClick: () => void,
  hover?: boolean,
}

// Component Button
export const Button = ({ children, className, onClick, hover }: ButtonProps) => {
  return (
    <button
      className={`hover:cursor-pointer ${hover ? 'hover:bg-[#538fc3ae] transition-all duration-500' : ''} ${className}`}
      onClick={onClick}
    >
      {children}
    </button>
  )
}