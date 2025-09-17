import React from 'react';
import { cn } from '../../lib/utils';

interface PanelProps {
  children: React.ReactNode;
  className?: string;
}

export const Panel: React.FC<PanelProps> = ({ children, className }) => {
  return (
    <div className={cn('bg-white border border-gray-200 rounded-lg shadow-sm overflow-hidden', className)}>
      {children}
    </div>
  );
};

interface PanelHeaderProps {
  children: React.ReactNode;
  className?: string;
}

export const PanelHeader: React.FC<PanelHeaderProps> = ({ children, className }) => {
  return (
    <div className={cn('border-b border-gray-200 bg-gray-50 px-4 py-3', className)}>
      {children}
    </div>
  );
};

interface PanelContentProps {
  children: React.ReactNode;
  className?: string;
}

export const PanelContent: React.FC<PanelContentProps> = ({ children, className }) => {
  return (
    <div className={cn('p-0', className)}>
      {children}
    </div>
  );
};

interface PanelTitleProps {
  children: React.ReactNode;
  className?: string;
}

export const PanelTitle: React.FC<PanelTitleProps> = ({ children, className }) => {
  return (
    <h3 className={cn('text-lg font-medium text-gray-900', className)}>
      {children}
    </h3>
  );
};

interface PanelDescriptionProps {
  children: React.ReactNode;
  className?: string;
}

export const PanelDescription: React.FC<PanelDescriptionProps> = ({ children, className }) => {
  return (
    <p className={cn('text-sm text-gray-600 mt-1', className)}>
      {children}
    </p>
  );
};
