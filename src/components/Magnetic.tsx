import React, { useRef } from 'react';

interface MagneticProps {
  children: React.ReactNode;
  disabled?: boolean;
  strength?: number;
  className?: string;
}

export function Magnetic({
  children,
  disabled = false,
  strength = 0.22,
  className = '',
}: MagneticProps) {
  const ref = useRef<HTMLDivElement>(null);

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (disabled || !ref.current) return;
    const rect = ref.current.getBoundingClientRect();
    const relX = e.clientX - (rect.left + rect.width / 2);
    const relY = e.clientY - (rect.top + rect.height / 2);

    // Constrain to an understated small magnetic radius (max ~8px)
    const maxOffset = 8;
    const moveX = Math.max(-maxOffset, Math.min(maxOffset, relX * strength));
    const moveY = Math.max(-maxOffset, Math.min(maxOffset, relY * strength));

    ref.current.style.transform = `translate3d(${moveX.toFixed(2)}px, ${moveY.toFixed(2)}px, 0)`;
  };

  const handleMouseLeave = () => {
    if (!ref.current) return;
    ref.current.style.transform = 'translate3d(0px, 0px, 0)';
  };

  return (
    <div
      ref={ref}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      className={`inline-block transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] will-change-transform ${className}`}
    >
      {children}
    </div>
  );
}
