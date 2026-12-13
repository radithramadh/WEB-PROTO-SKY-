import React, { useRef, useEffect } from 'react';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import '../styles/animations.css';

gsap.registerPlugin(ScrollTrigger);

/**
 * AnimatedSection – a lightweight wrapper that settles each panel into the register
 * when the element scrolls into view. It respects the user's "prefers-reduced-motion"
 * setting and disables the animation for accessibility.
 */
const AnimatedSection = ({ children, className = '' }) => {
  const ref = useRef(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) {
      // Skip animation – keep the full section visible immediately.
      gsap.set(el, { x: 0 });
      return;
    }

    const tween = gsap.fromTo(
      el,
      { x: 6 },
      {
        x: 0,
        duration: 0.3,
        ease: 'power2.out',
        immediateRender: false,
        scrollTrigger: {
          trigger: el,
          start: 'top 80%', // when top of element reaches 80% viewport height
          toggleActions: 'play none none none',
        },
      }
    );
    return () => {
      tween.scrollTrigger?.kill();
      tween.kill();
    };
  }, []);

  return <div ref={ref} className={`gsap-hidden ${className}`}>{children}</div>;
};

export default AnimatedSection;
