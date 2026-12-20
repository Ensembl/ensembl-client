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

import { getMetadataItems } from 'src/content/app/regulatory-activity-viewer/components/activity-viewer-sidebar/configurations-view/epigenome-filters/getEpigenomeCounts';
import { sortEpigenomes } from 'src/content/app/regulatory-activity-viewer/components/selected-epigenomes/epigenomes-sorter/sortEpigenomes';
import { getCombinedEpigenomes } from 'src/content/app/regulatory-activity-viewer/helpers/combine-epigenomes/combineEpigenomes';
import { filterEpigenomes } from 'src/content/app/regulatory-activity-viewer/helpers/filter-epigenomes/filterEpigenomes';

import type { Epigenome } from 'src/content/app/regulatory-activity-viewer/types/epigenome';

const intestine = { value: 'intestine' };
const smallIntestine = {
  value: 'small intestine',
  ontology: {
    curie: 'UBERON:0002108',
    url: 'https://purl.obolibrary.org/obo/UBERON_0002108'
  }
};
const stomach = { value: 'stomach' };

const epigenomes: Epigenome[] = [
  { id: 'one', term: smallIntestine, organs: [intestine, smallIntestine] },
  { id: 'two', term: stomach, organs: [stomach] },
  {
    id: 'three',
    term: 'small intestine',
    organs: ['intestine', 'small intestine']
  },
  { id: 'four', term: smallIntestine }
];

it('matches and counts individual metadata entries for each epigenome', () => {
  const selectionCriteria = {
    term: new Set(['small intestine']),
    organs: new Set(['intestine', 'small intestine'])
  };

  expect(
    filterEpigenomes({ epigenomes, selectionCriteria }).map(({ id }) => id)
  ).toEqual(['one', 'three']);

  const { counts, metadataItems } = getMetadataItems({
    epigenomes,
    selectionCriteria,
    dimensionName: 'organs',
    metadataItems: {
      name: 'Organs',
      type: 'categorical_with_ontology',
      values: [intestine, smallIntestine, stomach],
      default_set: { type: 'exclude', values: [] }
    }
  });

  expect(counts).toEqual({ intestine: 2, 'small intestine': 2 });
  expect(metadataItems.values).toEqual([intestine, smallIntestine]);
});

it('sorts and combines by category values while retaining metadata', () => {
  expect(
    sortEpigenomes({
      epigenomes: [epigenomes[1], epigenomes[0]],
      sortingDimensions: ['term']
    }).map(({ id }) => id)
  ).toEqual(['one', 'two']);

  const combined = getCombinedEpigenomes({
    baseEpigenomes: [epigenomes[2], epigenomes[1], epigenomes[0]],
    combiningDimensions: ['organs'],
    allEpigenomeDimensions: ['term', 'organs']
  });

  expect(combined).toEqual([
    { id: 'three, one', term: smallIntestine },
    { id: 'two', term: stomach }
  ]);
  expect(epigenomes[0].organs).toEqual([intestine, smallIntestine]);
});

it('keeps a comma-delimited category separate from multiple entries', () => {
  const single = { id: 'one', sex: 'female, male' };
  const multiple = { id: 'two', sex: ['female', 'male'] };

  expect(
    getCombinedEpigenomes({
      baseEpigenomes: [single, multiple],
      combiningDimensions: ['organs'],
      allEpigenomeDimensions: ['sex', 'organs']
    })
  ).toEqual([single, multiple]);
});
