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

import type {
  TrackCategoryConfiguration,
  TrackSelection
} from 'src/content/app/genome-browser/state/types/track-configuration';

export const genomeId = 'test-genome';
export const otherGenomeId = 'other-genome';
export const liverSample = 'Liver sample';

// Selection IDs link entries to groups. Track UUIDs identify the tracks.
export const liverRunA = {
  selection_id: 'run-a',
  display_label: 'Liver coverage A',
  selection_level: 'run',
  data_type: 'rnaseq',
  metadata: {
    Tissue: 'Liver',
    Sex: 'female',
    Cohort: 'Cohort A',
    'Track type': 'Coverage forward'
  },
  track_products: [
    {
      track_type: 'bigwig',
      track_id: '00000000-0000-4000-8000-000000000001',
      description: 'Coverage for the liver sample.',
      sources: [
        {
          name: 'Test archive',
          url: 'https://example.org/run-a',
          details: 'Run A'
        }
      ]
    }
  ]
} satisfies TrackSelection;

export const liverRunB = {
  ...liverRunA,
  selection_id: 'run-b',
  display_label: 'Liver coverage B',
  metadata: {
    ...liverRunA.metadata,
    Sex: 'male',
    Cohort: 'Cohort B',
    'Track type': 'Coverage reverse'
  },
  track_products: [
    {
      ...liverRunA.track_products[0],
      track_id: '00000000-0000-4000-8000-000000000002',
      sources: []
    }
  ]
} satisfies TrackSelection;

export const brainRun = {
  ...liverRunA,
  selection_id: 'run-c',
  display_label: 'Brain gene model',
  metadata: {
    Tissue: 'Brain',
    Sex: 'unknown',
    Cohort: 'Cohort C',
    'Track type': 'Gene model'
  },
  track_products: [
    {
      track_type: 'bigbed',
      track_id: '00000000-0000-4000-8000-000000000003',
      description: 'Gene model for the brain sample.',
      sources: []
    }
  ]
} satisfies TrackSelection;

export const createTranscriptomicConfiguration =
  (): TrackCategoryConfiguration => ({
    genome_id: genomeId,
    track_count: 3,
    selections: structuredClone([liverRunA, liverRunB, brainRun]),
    selection_hierarchy: [
      {
        level: 'tissue',
        selectable: false,
        value: 'brain',
        display_label: 'Brain',
        selection_ids: [brainRun.selection_id],
        children: []
      },
      {
        level: 'tissue',
        selectable: false,
        value: 'liver',
        display_label: 'Liver',
        selection_ids: [],
        children: [
          {
            level: 'biosample',
            value: liverSample,
            display_label: liverSample,
            selection_ids: [liverRunA.selection_id, liverRunB.selection_id],
            children: []
          }
        ]
      }
    ],
    filters: {
      core: {
        Sex: ['female', 'male', 'unknown'].map((value) => ({
          value,
          count: 1
        })),
        Tissue: [
          { value: 'Brain', count: 1 },
          { value: 'Liver', count: 2 }
        ],
        'Track type': [
          'Coverage forward',
          'Coverage reverse',
          'Gene model'
        ].map((value) => ({ value, count: 1 }))
      },
      extra: {
        Cohort: ['Cohort A', 'Cohort B', 'Cohort C'].map((value) => ({
          value,
          count: 1
        }))
      }
    }
  });
