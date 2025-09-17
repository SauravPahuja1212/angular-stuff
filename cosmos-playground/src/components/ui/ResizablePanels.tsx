/**
 * ResizablePanels Component
 *
 * A wrapper around react-resizable-panels for creating resizable panel layouts
 * in the playground editor. Provides consistent styling and behavior.
 */

import React from 'react';
import { Panel, PanelGroup, PanelResizeHandle } from 'react-resizable-panels';
import { cn } from '@/lib/utils';
import { GripVertical } from 'lucide-react';

export interface ResizablePanelGroupProps {
  direction: 'horizontal' | 'vertical';
  className?: string;
  children: React.ReactNode;
  id?: string;
  storage?: {
    getItem: (name: string) => string | null;
    setItem: (name: string, value: string) => void;
  };
}

export interface ResizablePanelProps {
  defaultSize?: number;
  minSize?: number;
  maxSize?: number;
  className?: string;
  children: React.ReactNode;
  id?: string;
  collapsible?: boolean;
  collapsedSize?: number;
}

export interface ResizableHandleProps {
  className?: string;
  withHandle?: boolean;
  id?: string;
}

const ResizablePanelGroup = React.forwardRef<
  React.ElementRef<typeof PanelGroup>,
  ResizablePanelGroupProps
>(({ className, direction, children, id, storage, ...props }, ref) => (
  <PanelGroup
    ref={ref}
    direction={direction}
    className={cn('flex h-full w-full', className)}
    id={id}
    storage={storage}
    {...props}
  >
    {children}
  </PanelGroup>
));

ResizablePanelGroup.displayName = 'ResizablePanelGroup';

const ResizablePanel = React.forwardRef<React.ElementRef<typeof Panel>, ResizablePanelProps>(
  ({ className, children, ...props }, ref) => (
    <Panel ref={ref} className={cn('relative', className)} {...props}>
      {children}
    </Panel>
  ),
);

ResizablePanel.displayName = 'ResizablePanel';

const ResizableHandle: React.FC<ResizableHandleProps> = ({
  withHandle = false,
  className,
  id,
  ...props
}) => (
  <PanelResizeHandle
    id={id}
    className={cn(
      'relative flex w-px items-center justify-center bg-border after:absolute after:inset-y-0 after:left-1/2 after:w-1 after:-translate-x-1/2 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring focus-visible:ring-offset-1 data-[panel-group-direction=vertical]:h-px data-[panel-group-direction=vertical]:w-full data-[panel-group-direction=vertical]:after:left-0 data-[panel-group-direction=vertical]:after:h-1 data-[panel-group-direction=vertical]:after:w-full data-[panel-group-direction=vertical]:after:-translate-y-1/2 data-[panel-group-direction=vertical]:after:translate-x-0 [&[data-panel-group-direction=vertical]>div]:rotate-90',
      className,
    )}
    {...props}
  >
    {withHandle && (
      <div className="z-10 flex h-4 w-3 items-center justify-center rounded-sm border bg-border">
        <GripVertical className="h-2.5 w-2.5" />
      </div>
    )}
  </PanelResizeHandle>
);

ResizableHandle.displayName = 'ResizableHandle';

export { ResizablePanelGroup, ResizablePanel, ResizableHandle };
