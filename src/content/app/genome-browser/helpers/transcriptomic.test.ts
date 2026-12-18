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
  filterTranscriptomicSelections,
  getTranscriptomicFilterOptions,
  groupTranscriptomicSelectionHierarchy,
  groupTranscriptomicTracks,
  resolveTranscriptomicTracks
} from './transcriptomic';

import {
  brainRun,
  createTranscriptomicConfiguration,
  liverRunA,
  liverRunB,
  liverSample
} from 'tests/fixtures/transcriptomic';
import type {
  TranscriptomicFilters,
  TranscriptomicSelection
} from 'src/content/app/genome-browser/state/types/transcriptomic';

const trackA = liverRunA.track_products[0];
const trackB = liverRunB.track_products[0];
const brainTrack = brainRun.track_products[0];

describe('resolving configured tracks', () => {
  it('looks up UUIDs and keeps the catalogue order and labels', () => {
    const product = { ...trackA, display_label: liverRunA.display_label };
    const updatedSelection: TranscriptomicSelection = {
      ...liverRunA,
      selection_id: 'updated-selection-id',
      track_products: [product]
    };

    const tracks = resolveTranscriptomicTracks(
      [updatedSelection, liverRunB, brainRun],
      [trackB.track_id, 'removed-track', trackA.track_id]
    );

    expect(tracks).toMatchObject([
      {
        track_id: trackA.track_id,
        label: liverRunA.display_label,
        description: trackA.description,
        sources: trackA.sources
      },
      { track_id: trackB.track_id, label: liverRunB.display_label }
    ]);
  });

  it('orders the sidebar groups using the hierarchy from Track API', () => {
    const configuration = createTranscriptomicConfiguration();
    const tracks = resolveTranscriptomicTracks(configuration.selections, [
      trackA.track_id,
      brainTrack.track_id
    ]);

    expect(groupTranscriptomicTracks(tracks, configuration)).toMatchObject([
      { label: 'Brain', tracks: [{ track_id: brainTrack.track_id }] },
      { label: 'Liver', tracks: [{ track_id: trackA.track_id }] }
    ]);
  });
});

describe('filtering available tracks', () => {
  const selections = [liverRunA, liverRunB, brainRun];

  it.each<{ filters: TranscriptomicFilters; expected: string[] }>([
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
        filterTranscriptomicSelections(selections, filters).map(
          ({ selection_id }) => selection_id
        )
      ).toEqual(expected);
    }
  );

  it('excludes tracks without a value for an active filter', () => {
    const track = { ...liverRunA, metadata: { Tissue: 'Liver' } };
    expect(
      filterTranscriptomicSelections([track], { Sex: ['female'] })
    ).toEqual([]);
  });

  it('counts choices from the other active filters and merges case variants', () => {
    const configuration = createTranscriptomicConfiguration();
    configuration.filters.core.Sex.push({ value: 'Female', count: 1 });

    const options = getTranscriptomicFilterOptions(configuration, {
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
    const options = getTranscriptomicFilterOptions(
      createTranscriptomicConfiguration(),
      { Tissue: ['Brain'], Sex: ['male'] }
    );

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

  expect(
    groupTranscriptomicSelectionHierarchy(selections, hierarchy)
  ).toMatchObject([
    {
      label: 'Unspecified study',
      selections: [brainRun],
      trackIds: [brainTrack.track_id, trackA.track_id, trackB.track_id],
      children: [{ label: liverSample }]
    }
  ]);

  const matching = filterTranscriptomicSelections(selections, {
    Tissue: ['Brain']
  });
  expect(
    groupTranscriptomicSelectionHierarchy(matching, hierarchy)
  ).toMatchObject([{ trackIds: [brainTrack.track_id], children: [] }]);
});
