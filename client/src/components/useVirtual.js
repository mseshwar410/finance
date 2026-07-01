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

  // Synchronously reset scroll state during render if items length or first item identifier changes
  const [prevItems, setPrevItems] = useState(items);
  const getIdentifier = (item) => item?.id ?? item?.key ?? item;
  const itemsChanged = items.length !== prevItems.length || 
    (items.length > 0 && getIdentifier(items[0]) !== getIdentifier(prevItems[0]));
  
  if (itemsChanged) {
    setPrevItems(items);
    setScrollTop(0);
  }

  const firstId = items[0] ? getIdentifier(items[0]) : null;
  const itemsLen = items.length;

  // Reset DOM scrollbar to top when items content/length changes
  useEffect(() => {
    if (containerRef.current) {
      containerRef.current.scrollTop = 0;
    }
  }, [itemsLen, firstId]);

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
