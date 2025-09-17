import React from 'react';
import { cn } from '../../lib/utils';

interface ScrollAreaProps {
  children: React.ReactNode;
  className?: string;
  orientation?: 'vertical' | 'horizontal' | 'both';
  scrollHideDelay?: number;
}

export const ScrollArea: React.FC<ScrollAreaProps> = ({
  children,
  className,
  orientation = 'vertical',
}) => {
  const scrollbarClasses = {
    vertical: 'overflow-y-auto overflow-x-hidden',
    horizontal: 'overflow-x-auto overflow-y-hidden',
    both: 'overflow-auto',
  };

  return (
    <div
      className={cn(
        'relative',
        scrollbarClasses[orientation],
        'scrollbar-thin scrollbar-track-transparent scrollbar-thumb-gray-300 hover:scrollbar-thumb-gray-400',
        '[&::-webkit-scrollbar]:w-2 [&::-webkit-scrollbar]:h-2',
        '[&::-webkit-scrollbar-track]:bg-transparent',
        '[&::-webkit-scrollbar-thumb]:bg-gray-300 [&::-webkit-scrollbar-thumb]:rounded-full',
        '[&::-webkit-scrollbar-thumb]:hover:bg-gray-400',
        className,
      )}
    >
      {children}
    </div>
  );
};

interface ScrollBarProps {
  orientation: 'vertical' | 'horizontal';
  className?: string;
}

export const ScrollBar: React.FC<ScrollBarProps> = ({ orientation, className }) => {
  return (
    <div
      className={cn(
        'flex touch-none select-none transition-colors',
        orientation === 'vertical' && 'h-full w-2.5 border-l border-l-transparent p-[1px]',
        orientation === 'horizontal' && 'h-2.5 w-full border-t border-t-transparent p-[1px]',
        className,
      )}
    >
      <div
        className={cn(
          'relative flex-1 rounded-full bg-border',
          orientation === 'vertical' ? 'w-full' : 'h-full',
        )}
      />
    </div>
  );
};

export default ScrollArea;
