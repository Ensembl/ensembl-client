/**
 * See the NOTICE file distributed with this work for additional information
 * regarding copyright ownership.
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */

import { useState, useEffect } from 'react';

import useDOMElement from './useDOMElement';

export default function useHover<T extends HTMLElement>() {
  const [element, elementRef] = useDOMElement<T>();
  const [hoveredElement, setHoveredElement] = useState<T | null>(null);

  useEffect(() => {
    if (!element) {
      return;
    }

    let isTouched = false;

    const handleMouseEnter = () => {
      if (!isTouched) {
        setHoveredElement(element);
      }
      isTouched = false;
    };
    const handleMouseLeave = () => {
      setHoveredElement(null);
    };
    const handleTouch = () => {
      isTouched = true;
    };

    element.addEventListener('mouseenter', handleMouseEnter);
    element.addEventListener('mouseleave', handleMouseLeave);
    element.addEventListener('click', handleMouseLeave);
    element.addEventListener('touchstart', handleTouch, { passive: true });

    // cancel hover state if user switches to a different tab
    document.addEventListener('visibilitychange', handleMouseLeave);

    return () => {
      element.removeEventListener('mouseenter', handleMouseEnter);
      element.removeEventListener('mouseleave', handleMouseLeave);
      element.removeEventListener('click', handleMouseLeave);
      element.removeEventListener('touchstart', handleTouch);
      document.removeEventListener('visibilitychange', handleMouseLeave);
    };
  }, [element]);

  return {
    element,
    elementRef,
    isHovered: element !== null && hoveredElement === element
  };
}
