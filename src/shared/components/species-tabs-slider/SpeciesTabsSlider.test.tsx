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

import { fireEvent, render, screen } from '@testing-library/react';

import { CompactAppBarContext } from 'src/shared/components/app-bar/AppBar';
import SpeciesTabsSlider from './SpeciesTabsSlider';
import type { Props } from 'src/shared/components/selected-species/SelectedSpecies';
import type { CommittedItem } from 'src/content/app/species-selector/types/committedItem';

const human = {
  genome_id: 'human',
  common_name: 'Human',
  assembly: { name: 'GRCh38.p14' }
} as CommittedItem;
const mouse = {
  genome_id: 'mouse',
  common_name: 'Mouse',
  assembly: { name: 'GRCm39' }
} as CommittedItem;

const Genome = ({ species, onClick, disabled }: Props) => (
  <button disabled={disabled} onClick={() => onClick?.(species)}>
    {species.common_name}
  </button>
);

const renderGenomes = (active = false, onClick = vi.fn()) =>
  render(
    <CompactAppBarContext
      value={{ controls: <a href="/genome-selector/manage">Manage</a> }}
    >
      <SpeciesTabsSlider>
        <Genome species={mouse} onClick={onClick} />
        <Genome species={human} isActive={active} />
      </SpeciesTabsSlider>
    </CompactAppBarContext>
  );

it('keeps the active genome and assembly visible among multiple genomes', () => {
  const { container } = renderGenomes(true);
  expect(container.querySelector('summary')?.textContent).toBe(
    'Human · GRCh38.p14'
  );
});

it('describes a multi-genome scope without implying an active genome', () => {
  const { container } = renderGenomes();
  expect(container.querySelector('summary')?.textContent).toBe(
    '2 genomes in use'
  );
});

it('preserves switching and management, and dismisses with Escape', () => {
  const onClick = vi.fn();
  const { container } = renderGenomes(true, onClick);
  const details = container.querySelector('details')!;
  details.open = true;
  fireEvent.click(screen.getByRole('button', { name: 'Mouse' }));
  expect(onClick).toHaveBeenCalledWith(mouse);
  expect(
    screen.getByRole('link', { name: 'Manage' }).getAttribute('href')
  ).toBe('/genome-selector/manage');
  fireEvent.keyDown(document, { key: 'Escape' });
  expect(details.open).toBe(false);
  expect(document.activeElement).toBe(container.querySelector('summary'));
});
