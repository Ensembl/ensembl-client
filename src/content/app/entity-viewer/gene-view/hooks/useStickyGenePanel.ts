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

import { useEffect, useRef, type RefObject } from 'react';

import styles from './stickyGenePanel.module.css';

// Keep the headings in the vertical page scroll while their tables can scroll horizontally.
const useStickyGenePanel = (scrollRef: RefObject<HTMLDivElement | null>) => {
  const tabsRef = useRef<HTMLDivElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const scrollContainer = scrollRef.current;
    const tabs = tabsRef.current;
    const content = contentRef.current;
    if (!scrollContainer || !tabs || !content) {
      return;
    }

    const offsets = new WeakMap<HTMLElement, number>();
    let frame = 0;
    const update = () => {
      let nextTop = tabs.getBoundingClientRect().bottom;
      const headings = content.querySelectorAll<HTMLElement>(
        `.${styles.sticky}`
      );
      headings.forEach((heading) => {
        const rect = heading.getBoundingClientRect();
        const originalTop = rect.top - (offsets.get(heading) ?? 0);
        const offset = Math.max(0, nextTop - originalTop);
        heading.style.setProperty('--gene-panel-heading-offset', `${offset}px`);
        offsets.set(heading, offset);
        nextTop = originalTop + offset + rect.height;
      });
    };
    const scheduleUpdate = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(update);
    };
    const resizeObserver = new ResizeObserver(scheduleUpdate);
    resizeObserver.observe(tabs);
    resizeObserver.observe(content);
    resizeObserver.observe(scrollContainer);
    const mutationObserver = new MutationObserver(scheduleUpdate);
    mutationObserver.observe(content, { childList: true, subtree: true });
    scrollContainer.addEventListener('scroll', update, { passive: true });
    update();

    return () => {
      cancelAnimationFrame(frame);
      resizeObserver.disconnect();
      mutationObserver.disconnect();
      scrollContainer.removeEventListener('scroll', update);
    };
  }, [scrollRef]);

  return { tabsRef, contentRef };
};

export default useStickyGenePanel;
