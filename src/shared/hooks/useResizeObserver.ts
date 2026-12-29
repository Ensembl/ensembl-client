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

// modified from https://github.com/ZeeCoder/use-resize-observer/blob/master/src/index.js

import { useEffect, useState } from 'react';
import windowService from 'src/services/window-service';

import useDOMElement from './useDOMElement';

export default function useResizeObserver<T extends HTMLElement>() {
  const [element, ref] = useDOMElement<T>();
  const [size, setSize] = useState({ width: 0, height: 0 });

  useEffect(() => {
    if (!element) {
      return;
    }

    const ResizeObserver = windowService.getResizeObserver();
    const resizeObserver = new ResizeObserver((entries) => {
      if (!Array.isArray(entries)) {
        return;
      }

      // We are only observing one element
      const entry = entries[0];

      if (!entry) {
        return;
      }

      // `Math.round` is in line with how CSS resolves sub-pixel values
      const newWidth = Math.round(entry.contentRect.width);
      const newHeight = Math.round(entry.contentRect.height);
      setSize((size) =>
        size.width === newWidth && size.height === newHeight
          ? size
          : { width: newWidth, height: newHeight }
      );
    });

    resizeObserver.observe(element);

    return () => resizeObserver.unobserve(element);
  }, [element]);

  return { ref, ...size };
}
