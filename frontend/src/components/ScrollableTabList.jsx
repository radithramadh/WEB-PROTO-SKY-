import React, { useCallback, useEffect, useRef, useState } from 'react';

/**
 * Horizontal tablist container that adds left/right scroll-edge fade cues
 * when its content overflows horizontally.
 */
export default function ScrollableTabList({
  children,
  className = '',
  wrapClassName = '',
  'aria-label': ariaLabel,
  onKeyDown,
  ...rest
}) {
  const scrollerRef = useRef(null);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(false);

  const updateScrollCue = useCallback(() => {
    const el = scrollerRef.current;
    if (!el) return;
    const { scrollLeft, scrollWidth, clientWidth } = el;
    setCanScrollLeft(scrollLeft > 4);
    setCanScrollRight(scrollLeft + clientWidth < scrollWidth - 4);
  }, []);

  useEffect(() => {
    const el = scrollerRef.current;
    if (!el) return undefined;

    updateScrollCue();
    el.addEventListener('scroll', updateScrollCue, { passive: true });
    window.addEventListener('resize', updateScrollCue);

    let observer;
    if (typeof ResizeObserver !== 'undefined') {
      observer = new ResizeObserver(updateScrollCue);
      observer.observe(el);
    }

    return () => {
      el.removeEventListener('scroll', updateScrollCue);
      window.removeEventListener('resize', updateScrollCue);
      if (observer) observer.disconnect();
    };
  }, [updateScrollCue, children]);

  const wrapClasses = [
    'sky-tabs-wrap',
    canScrollLeft ? 'sky-tabs-fade-left' : '',
    canScrollRight ? 'sky-tabs-fade-right' : '',
    wrapClassName,
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <div className={wrapClasses}>
      <div
        ref={scrollerRef}
        role="tablist"
        aria-label={ariaLabel}
        className={`sky-tabs ${className}`.trim()}
        onKeyDown={onKeyDown}
        {...rest}
      >
        {children}
      </div>
    </div>
  );
}
