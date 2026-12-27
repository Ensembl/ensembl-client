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

import {
  createHelpPopupHistory,
  helpPopupHistoryReducer
} from './helpPopupHistory';

describe('helpPopupHistoryReducer', () => {
  const first = { slug: 'one' };
  const second = { slug: 'two' };
  const third = { slug: 'three' };

  it('starts at the initial article and stays there at either history boundary', () => {
    const history = createHelpPopupHistory(first);

    expect(history.references[history.index]).toEqual(first);
    expect(helpPopupHistoryReducer(history, { type: 'back' })).toBe(history);
    expect(helpPopupHistoryReducer(history, { type: 'forward' })).toBe(history);
  });

  it('moves back and forward without changing the history entries', () => {
    const initial = createHelpPopupHistory(first);
    const opened = helpPopupHistoryReducer(initial, {
      type: 'open',
      reference: second
    });
    const previous = helpPopupHistoryReducer(opened, { type: 'back' });
    const next = helpPopupHistoryReducer(previous, { type: 'forward' });

    expect(initial.references).toEqual([first]);
    expect(previous.references).toBe(opened.references);
    expect(previous.references[previous.index]).toEqual(first);
    expect(next).toEqual(opened);
    expect(helpPopupHistoryReducer(next, { type: 'forward' })).toBe(next);
  });

  it('replaces forward entries when an article is opened after going back', () => {
    const opened = helpPopupHistoryReducer(createHelpPopupHistory(first), {
      type: 'open',
      reference: second
    });
    const previous = helpPopupHistoryReducer(opened, { type: 'back' });
    const branched = helpPopupHistoryReducer(previous, {
      type: 'open',
      reference: third
    });

    expect(branched.references).toEqual([first, third]);
    expect(branched.references[branched.index]).toEqual(third);
    expect(helpPopupHistoryReducer(branched, { type: 'forward' })).toBe(
      branched
    );
    expect(opened.references).toEqual([first, second]);
  });
});
