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

import type { SlugReference } from './types';

type HelpPopupHistory = {
  references: SlugReference[];
  index: number;
};

type HistoryAction =
  | { type: 'open'; reference: SlugReference }
  | { type: 'back' }
  | { type: 'forward' };

export const createHelpPopupHistory = (
  reference: SlugReference
): HelpPopupHistory => ({
  references: [reference],
  index: 0
});

export const helpPopupHistoryReducer = (
  history: HelpPopupHistory,
  action: HistoryAction
): HelpPopupHistory => {
  const { references, index } = history;

  switch (action.type) {
    case 'open':
      return {
        references: [...references.slice(0, index + 1), action.reference],
        index: index + 1
      };
    case 'back':
      return index > 0 ? { ...history, index: index - 1 } : history;
    case 'forward':
      return index < references.length - 1
        ? { ...history, index: index + 1 }
        : history;
  }
};
