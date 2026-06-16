import { useState, useEffect, useRef, useMemo } from 'react';

export function useVirtual({
  items = [],
  rowHeight = 52,
  buffer = 8,
  isPrinting = false,
  initialContainerHeight = 500
}) {
  const [scrollTop, setScrollTop] = useState(0);
  const [containerHeight, setContainerHeight] = useState(initialContainerHeight);
  const containerRef = useRef(null);

  const handleScroll = (e) => {
    setScrollTop(e.currentTarget.scrollTop);
  };

  useEffect(() => {
    if (containerRef.current) {
      setContainerHeight(containerRef.current.clientHeight || initialContainerHeight);
      const resizeObserver = new ResizeObserver((entries) => {
        for (let entry of entries) {
          setContainerHeight(entry.contentRect.height || initialContainerHeight);
        }
      });
      resizeObserver.observe(containerRef.current);
      return () => resizeObserver.disconnect();
    }
  }, [initialContainerHeight]);

  const totalItems = items.length;
  const startIndex = isPrinting ? 0 : Math.max(0, Math.floor(scrollTop / rowHeight) - buffer);
  const endIndex = isPrinting ? totalItems : Math.min(totalItems, Math.ceil((scrollTop + containerHeight) / rowHeight) + buffer);

  const visibleItems = useMemo(() => {
    return items.slice(startIndex, endIndex);
  }, [items, startIndex, endIndex]);

  const topSpacerHeight = startIndex * rowHeight;
  const bottomSpacerHeight = (totalItems - endIndex) * rowHeight;

  return {
    containerRef,
    handleScroll,
    visibleItems,
    topSpacerHeight,
    bottomSpacerHeight,
    totalItems
  };
}
