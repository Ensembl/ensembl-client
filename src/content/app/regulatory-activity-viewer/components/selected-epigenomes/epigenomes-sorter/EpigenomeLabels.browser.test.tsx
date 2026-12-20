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

import { render } from 'vitest-browser-react';

import { RegionActivitySectionContext } from 'src/content/app/regulatory-activity-viewer/components/region-activity-section/RegionActivityTracksContext';

import EpigenomeLabels from './EpigenomeLabels';

it('displays wrapped scalar and array metadata in the hover tooltip', async () => {
  const biologicalGroup = { value: 'pluripotent cells and models' };
  const organs = [{ value: 'intestine' }, { value: 'small intestine' }];
  const defaultSet = { type: 'exclude' as const, values: [] };

  const screen = await render(
    <RegionActivitySectionContext
      value={{
        trackPositions: [{ id: ['one'], y: 0, height: 24 }],
        setTrackPositions: () => {}
      }}
    >
      <EpigenomeLabels
        epigenomes={[
          {
            id: 'one',
            label: 'Sample',
            biological_group: biologicalGroup,
            organs
          }
        ]}
        sortingDimensions={['biological_group']}
        displayDimensions={['biological_group', 'organs']}
        allDimensions={{
          biological_group: {
            name: 'Biological group',
            type: 'categorical_with_ontology',
            values: [biologicalGroup],
            default_set: defaultSet
          },
          organs: {
            name: 'Organs',
            type: 'categorical_with_ontology',
            values: organs,
            default_set: defaultSet
          }
        }}
      />
    </RegionActivitySectionContext>
  );

  await screen.getByText('Sample').hover();
  await expect
    .element(screen.getByText('pluripotent cells and models'))
    .toBeVisible();
  await expect
    .element(screen.getByText('intestine, small intestine'))
    .toBeVisible();
});
