// Interface Button Props
interface ButtonProps {
  children?: React.ReactNode,
  className?: string,
  onClick: () => void,
  hover?: boolean,
  type?: "Button" | "Link",
  value?: string,
}

// Component Button
export const Button = ({ children, className, onClick, hover, type, value }: ButtonProps) => {
  return (
    <button
      className={`hover:cursor-pointer ${type ? `${hover ? 'hover:text-[#538fc3ae] hover:underline transition-all duration-500' : ''}` : `${hover ? 'hover:bg-[#538fc3ae] transition-all duration-500' : ''}`} ${className}`}
      onClick={onClick}
      value={value}
    >
      {children}
    </button>
  )
}