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
  createProteinCodingTranscript,
  createTranscriptMetadata
} from 'tests/fixtures/entity-viewer/transcript';
import { getTranscriptFlags } from './transcriptTableHelpers';
import { getDownloadableTranscriptTable } from './geneTranscriptsTableDownload';

it('includes both GENCODE labels in the table flags and CSV download', () => {
  const metadata = createTranscriptMetadata({
    gencode_basic: {
      label: 'GENCODE basic',
      value: 'GENCODE basic',
      definition: 'Basic transcripts'
    },
    gencode_primary: {
      label: 'GENCODE primary',
      value: 'GENCODE primary',
      definition: 'Primary transcripts'
    }
  });
  const transcript = createProteinCodingTranscript({ metadata });
  expect(getTranscriptFlags(transcript)).toEqual([
    'GENCODE basic',
    'GENCODE primary'
  ]);
  expect(
    getDownloadableTranscriptTable({ transcripts: [transcript] })
  ).toContain('"GENCODE basic, GENCODE primary"');
});
