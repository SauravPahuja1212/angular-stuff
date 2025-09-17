import React, { useEffect, useState, useCallback, useMemo } from 'react';
import { createPortal } from 'react-dom';
import useEditorStore from '../../stores/editorStore';

interface HighlightOverlayProps {
  targetElement: Element;
  isSelected?: boolean;
}

const HighlightOverlay: React.FC<HighlightOverlayProps> = ({
  targetElement,
  isSelected = false,
}) => {
  const [rect, setRect] = useState<DOMRect | null>(null);

  useEffect(() => {
    if (!targetElement) return;

    const updateRect = () => {
      setRect(targetElement.getBoundingClientRect());
    };

    updateRect();

    const resizeObserver = new ResizeObserver(updateRect);
    resizeObserver.observe(targetElement);

    window.addEventListener('scroll', updateRect, { passive: true });
    window.addEventListener('resize', updateRect, { passive: true });

    return () => {
      resizeObserver.disconnect();
      window.removeEventListener('scroll', updateRect);
      window.removeEventListener('resize', updateRect);
    };
  }, [targetElement]);

  if (!rect) return null;

  const style: React.CSSProperties = {
    position: 'fixed',
    top: rect.top,
    left: rect.left,
    width: rect.width,
    height: rect.height,
    pointerEvents: 'none',
    zIndex: 9999,
    transition: 'all 0.15s ease-out',
    borderRadius: '4px',
    border: isSelected
      ? '2px solid rgb(59, 130, 246)' // blue-500
      : '2px solid rgb(251, 191, 36)', // amber-400
    backgroundColor: isSelected
      ? 'rgba(59, 130, 246, 0.1)' // blue with low opacity
      : 'rgba(251, 191, 36, 0.1)', // amber with low opacity
    boxShadow: isSelected
      ? '0 0 0 1px rgba(59, 130, 246, 0.3)'
      : '0 0 0 1px rgba(251, 191, 36, 0.3)',
  };

  return createPortal(<div style={style} className="cosmos-inspector-highlight" />, document.body);
};

interface HoverHighlightProps {
  children?: React.ReactNode;
}

export const HoverHighlight: React.FC<HoverHighlightProps> = ({ children }) => {
  const {
    editorState,
    sourceMap,
    hoveredComponent,
    selectedComponent,
    actions: { setHoveredComponent, setSelectedComponent },
  } = useEditorStore();

  const [hoveredElement, setHoveredElement] = useState<Element | null>(null);
  const [selectedElement, setSelectedElement] = useState<Element | null>(null);

  // Find element by component ID
  const findElementByComponentId = useCallback((componentId: string): Element | null => {
    return document.querySelector(`[data-cosmos-id="${componentId}"]`);
  }, []);

  // Stabilize sourceMap reference to prevent unnecessary re-renders
  const sourceMapSize = sourceMap.size;
  const sourceMapStable = useMemo(() => sourceMap, [sourceMapSize]);

  // Update hover element when hoveredComponent changes
  useEffect(() => {
    if (hoveredComponent) {
      const element = findElementByComponentId(hoveredComponent);
      setHoveredElement(element);
    } else {
      setHoveredElement(null);
    }
  }, [hoveredComponent, findElementByComponentId]);

  // Update selected element when selectedComponent changes
  useEffect(() => {
    if (selectedComponent) {
      const element = findElementByComponentId(selectedComponent);
      setSelectedElement(element);
    } else {
      setSelectedElement(null);
    }
  }, [selectedComponent, findElementByComponentId]);

  // Mouse event handlers for inspector mode
  useEffect(() => {
    if (!editorState.inspectorMode) {
      setHoveredElement(null);
      setHoveredComponent(null);
      return;
    }

    const handleMouseOver = (event: Event) => {
      event.stopPropagation();

      const target = event.target as Element;
      const cosmosElement = target.closest('[data-cosmos-id]');

      if (cosmosElement) {
        const componentId = cosmosElement.getAttribute('data-cosmos-id');
        if (componentId && sourceMapStable.has(componentId)) {
          setHoveredComponent(componentId);
        }
      }
    };

    const handleMouseOut = (event: Event) => {
      event.stopPropagation();

      const target = event.target as Element;
      const cosmosElement = target.closest('[data-cosmos-id]');

      if (cosmosElement) {
        setHoveredComponent(null);
      }
    };

    const handleClick = (event: Event) => {
      event.preventDefault();
      event.stopPropagation();

      const target = event.target as Element;
      const cosmosElement = target.closest('[data-cosmos-id]');

      if (cosmosElement) {
        const componentId = cosmosElement.getAttribute('data-cosmos-id');
        if (componentId && sourceMapStable.has(componentId)) {
          setSelectedComponent(componentId);
        }
      }
    };

    // Store references to elements and handlers for cleanup
    const cosmosElements = Array.from(document.querySelectorAll('[data-cosmos-id]'));
    const originalCursors = new Map<Element, string>();

    cosmosElements.forEach((element) => {
      // Store original cursor style
      const originalCursor = (element as HTMLElement).style.cursor;
      originalCursors.set(element, originalCursor);

      element.addEventListener('mouseover', handleMouseOver, { capture: true });
      element.addEventListener('mouseout', handleMouseOut, { capture: true });
      element.addEventListener('click', handleClick, { capture: true });

      // Add cursor pointer style
      (element as HTMLElement).style.cursor = 'pointer';
    });

    return () => {
      cosmosElements.forEach((element) => {
        if (element && element.removeEventListener) {
          element.removeEventListener('mouseover', handleMouseOver, { capture: true });
          element.removeEventListener('mouseout', handleMouseOut, { capture: true });
          element.removeEventListener('click', handleClick, { capture: true });

          // Restore original cursor style
          const originalCursor = originalCursors.get(element) || '';
          (element as HTMLElement).style.cursor = originalCursor;
        }
      });
      originalCursors.clear();
    };
  }, [editorState.inspectorMode, sourceMapStable, setHoveredComponent, setSelectedComponent]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      setHoveredElement(null);
      setSelectedElement(null);
      setHoveredComponent(null);
      setSelectedComponent(null);
    };
  }, [setHoveredComponent, setSelectedComponent]);

  if (!editorState.inspectorMode) {
    return <>{children}</>;
  }

  return (
    <>
      {children}

      {/* Hover highlight */}
      {hoveredElement && hoveredComponent && hoveredComponent !== selectedComponent && (
        <HighlightOverlay targetElement={hoveredElement} isSelected={false} />
      )}

      {/* Selection highlight */}
      {selectedElement && selectedComponent && (
        <HighlightOverlay targetElement={selectedElement} isSelected={true} />
      )}
    </>
  );
};

export default HoverHighlight;
