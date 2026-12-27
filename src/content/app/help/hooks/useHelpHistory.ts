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

import { useState } from 'react';
import { useLocation, useNavigationType, NavigationType } from 'react-router';

type HelpHistory = {
  keys: string[];
  index: number;
};

const updateHistory = (
  { keys, index }: HelpHistory,
  key: string,
  navigationType: NavigationType
): HelpHistory => {
  switch (navigationType) {
    case NavigationType.Push:
      return { keys: [...keys.slice(0, index + 1), key], index: index + 1 };
    case NavigationType.Replace:
      return {
        keys: keys.map((entry, i) => (i === index ? key : entry)),
        index
      };
    case NavigationType.Pop: {
      const nextIndex = keys.indexOf(key);

      // An unobserved entry has no known position in this visit's history.
      return nextIndex === -1
        ? { keys: [key], index: 0 }
        : { keys, index: nextIndex };
    }
  }
};

/**
 * React-router uses the `history` library (maintained by the same team),
 * which adds a unique `key` property to every location.
 * Thus, even if several locations are associated with the same url,
 * as may happen when page1 links to page2, while page2 links to page1:
 * [page1 -> page2 -> page1], location keys will still be different.
 *
 * This can be used to distinguish a click on the browser back button
 * from a click on the browser forward button.
 */
const useHelpHistory = () => {
  const { key } = useLocation();
  const navigationType = useNavigationType();
  const [history, setHistory] = useState<HelpHistory>(() => ({
    keys: [key],
    index: 0
  }));

  if (history.keys[history.index] !== key) {
    setHistory(updateHistory(history, key, navigationType));
  }

  return {
    hasNext: history.index < history.keys.length - 1,
    hasPrevious: history.index > 0
  };
};

export default useHelpHistory;
