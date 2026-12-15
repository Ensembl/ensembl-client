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

import { fireEvent, render } from '@testing-library/react';
import { MemoryRouter } from 'react-router';

import {
  createProteinCodingTranscript,
  createTranscriptMetadata
} from 'tests/fixtures/entity-viewer/transcript';
import TranscriptInfoPanel from './TranscriptInfoPanel';

vi.mock('static/icons/icon_chevron.svg', () => ({ default: () => null }));

describe('TranscriptInfoPanel', () => {
  it.each([
    [false, false],
    [true, false],
    [false, true],
    [true, true]
  ])('shows GENCODE labels for basic=%s and primary=%s', (basic, primary) => {
    const metadata = createTranscriptMetadata({
      gencode_basic: basic
        ? {
            label: 'GENCODE basic',
            value: 'GENCODE basic',
            definition: 'Basic transcripts'
          }
        : null,
      gencode_primary: primary
        ? {
            label: 'GENCODE primary',
            value: 'GENCODE primary',
            definition: 'Primary transcripts'
          }
        : null
    });
    const transcript = createProteinCodingTranscript({
      metadata,
      external_references: []
    });
    const { queryByText, getByText } = render(
      <MemoryRouter>
        <TranscriptInfoPanel
          genomeId="human"
          gene={{ stable_id: 'gene' }}
          transcript={transcript}
        />
      </MemoryRouter>
    );
    expect(Boolean(queryByText('More information'))).toBe(basic || primary);
    if (basic || primary) {
      fireEvent.click(getByText('More information'));
    }
    expect(Boolean(queryByText('GENCODE basic'))).toBe(basic);
    expect(Boolean(queryByText('GENCODE primary'))).toBe(primary);
  });
});
