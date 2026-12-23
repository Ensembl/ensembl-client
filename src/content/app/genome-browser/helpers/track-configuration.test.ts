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
  filterTrackSelections,
  getTrackFilterOptions,
  groupTrackSelectionHierarchy
} from './track-configuration';

import {
  brainRun,
  createTranscriptomicConfiguration,
  liverRunA,
  liverRunB,
  liverSample
} from 'tests/fixtures/transcriptomic';
import type { TrackSelectionFilters } from 'src/content/app/genome-browser/state/types/track-configuration';

const trackA = liverRunA.track_products[0];
const trackB = liverRunB.track_products[0];
const brainTrack = brainRun.track_products[0];

describe('filtering available tracks', () => {
  const selections = [liverRunA, liverRunB, brainRun];

  it.each<{ filters: TrackSelectionFilters; expected: string[] }>([
    {
      filters: { Sex: [] },
      expected: [
        liverRunA.selection_id,
        liverRunB.selection_id,
        brainRun.selection_id
      ]
    },
    {
      filters: { Sex: ['FEMALE', 'male'] },
      expected: [liverRunA.selection_id, liverRunB.selection_id]
    },
    {
      filters: { Sex: ['female', 'unknown'], Tissue: ['liver'] },
      expected: [liverRunA.selection_id]
    }
  ])(
    'matches any value in each active filter ($filters)',
    ({ filters, expected }) => {
      expect(
        filterTrackSelections(selections, filters).map(
          ({ selection_id }) => selection_id
        )
      ).toEqual(expected);
    }
  );

  it('excludes tracks without a value for an active filter', () => {
    const track = { ...liverRunA, metadata: { Tissue: 'Liver' } };
    expect(filterTrackSelections([track], { Sex: ['female'] })).toEqual([]);
  });

  it('counts choices from the other active filters and merges case variants', () => {
    const configuration = createTranscriptomicConfiguration();
    configuration.filters.core.Sex.push({ value: 'Female', count: 1 });

    const options = getTrackFilterOptions(configuration, {
      Tissue: ['liver'],
      Sex: ['male']
    });

    expect(options.core.Sex).toEqual([
      { value: 'female', count: 1 },
      { value: 'male', count: 1 }
    ]);
    expect(options.extra.Cohort).toEqual([{ value: 'Cohort B', count: 1 }]);
  });

  it('keeps a checked value with no matches so it can be cleared', () => {
    const options = getTrackFilterOptions(createTranscriptomicConfiguration(), {
      Tissue: ['Brain'],
      Sex: ['male']
    });

    expect(options.core.Sex).toEqual([
      { value: 'male', count: 0 },
      { value: 'unknown', count: 1 }
    ]);
    expect(options.extra).toBeUndefined();
  });
});

it('builds groups with direct tracks and nested tracks, pruning empty branches', () => {
  const {
    selections,
    selection_hierarchy: [brain, liver]
  } = createTranscriptomicConfiguration();
  const hierarchy = [
    {
      ...liver,
      level: 'study',
      value: null,
      display_label: null,
      selection_ids: brain.selection_ids
    }
  ];

  expect(groupTrackSelectionHierarchy(selections, hierarchy)).toMatchObject([
    {
      label: 'Unspecified study',
      selections: [brainRun],
      trackIds: [brainTrack.track_id, trackA.track_id, trackB.track_id],
      children: [{ label: liverSample }]
    }
  ]);

  const matching = filterTrackSelections(selections, {
    Tissue: ['Brain']
  });
  expect(groupTrackSelectionHierarchy(matching, hierarchy)).toMatchObject([
    { trackIds: [brainTrack.track_id], children: [] }
  ]);
});
