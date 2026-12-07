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

import { MemoryRouter, useLocation } from 'react-router';
import { render } from 'vitest-browser-react';
import { userEvent } from 'vitest/browser';

import { validateGenomicLocation } from 'src/content/app/genome-browser/helpers/browserHelper';

import LocationOverLimitError from '../error-screen/LocationOverLimitError';
import NoFocusInterstitial from '../sequence-viewer-interstitial/NoFocusInterstitial';

vi.mock('static/icons/icon_alert_circle.svg', () => ({ default: () => null }));
vi.mock('static/icons/icon_close.svg', () => ({ default: () => null }));
vi.mock('static/icons/icon_question_circle.svg', () => ({
  default: () => null
}));

vi.mock('src/content/app/genome-browser/helpers/browserHelper', () => ({
  validateGenomicLocation: vi.fn()
}));

vi.mock('src/content/app/sequence-viewer/hooks/useSequenceViewerIds', () => ({
  default: () => ({
    genomeId: 'genome-id',
    genomeIdForUrl: 'genome-tag',
    genomeIdInUrl: 'genome-tag'
  })
}));

vi.mock('src/shared/state/genome/genomeApiSlice', () => ({
  useExampleObjectsForGenomeQuery: () => ({ currentData: [] })
}));

const { searchGenes, searchTranscripts } = vi.hoisted(() => ({
  searchGenes: vi.fn(),
  searchTranscripts: vi.fn()
}));

vi.mock('src/shared/state/api-slices/searchApiSlice', () => ({
  useLazySearchGenesQuery: () => [
    searchGenes,
    {
      isUninitialized: false,
      currentData: {
        matches: [{ stable_id: 'GENE1.1', unversioned_stable_id: 'GENE1' }]
      }
    }
  ],
  useLazySearchTranscriptsQuery: () => [
    searchTranscripts,
    {
      isUninitialized: false,
      currentData: {
        matches: [
          { stable_id: 'TRANSCRIPT1.1', unversioned_stable_id: 'TRANSCRIPT1' }
        ]
      }
    }
  ]
}));

const oversizedLocation = '1:1-5000001';
const locationAtLimit = '1:1-5000000';
const mockValidateLocation = vi.mocked(validateGenomicLocation);

const CurrentLocation = () => {
  const { pathname, search } = useLocation();
  return <output aria-label="Current URL">{pathname + search}</output>;
};

describe('Sequence Viewer search', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockValidateLocation.mockReset();
  });

  it('shows the size error in the interstitial without running feature searches', async () => {
    mockValidateLocation.mockResolvedValueOnce({ location: oversizedLocation });
    const screen = await render(
      <MemoryRouter initialEntries={['/sequence-viewer/genome-tag']}>
        <NoFocusInterstitial />
        <CurrentLocation />
      </MemoryRouter>
    );

    const input = screen.getByRole('textbox', { name: /location, gene/i });
    await input.fill(oversizedLocation);
    await screen.getByRole('button', { name: 'Find' }).click();

    await expect.element(input).toHaveAttribute('aria-invalid', 'true');
    await expect
      .element(
        screen.getByText('Location should be no larger than 5,000,000 bp')
      )
      .toBeVisible();
    await expect
      .element(screen.getByLabelText('Current URL'))
      .toHaveTextContent('/sequence-viewer/genome-tag');
    expect(searchGenes).not.toHaveBeenCalled();
    expect(searchTranscripts).not.toHaveBeenCalled();

    await input.fill(locationAtLimit);
    await expect.element(input).not.toHaveAttribute('aria-invalid');
  });

  it('recovers from a rejected URL with a feature search or a range at the limit', async () => {
    mockValidateLocation.mockRejectedValueOnce(new Error('Invalid location'));
    mockValidateLocation.mockResolvedValueOnce({ location: locationAtLimit });
    const screen = await render(
      <MemoryRouter
        initialEntries={[
          `/sequence-viewer/genome-tag?focus=location:${oversizedLocation}`
        ]}
      >
        <LocationOverLimitError
          genome={null}
          requestedLocation={oversizedLocation}
        />
        <CurrentLocation />
      </MemoryRouter>
    );

    const input = screen.getByRole('textbox', { name: /location, gene/i });
    await expect
      .element(
        screen.getByText(
          `The requested location ${oversizedLocation} is too large.`
        )
      )
      .toBeVisible();
    await expect.element(input).toHaveValue('');
    await input.fill('unknown-region:1-10');
    await userEvent.keyboard('{Enter}');

    await expect
      .element(screen.getByRole('link', { name: 'GENE1.1' }))
      .toHaveAttribute('href', '/sequence-viewer/genome-tag?focus=gene:GENE1');
    await expect
      .element(screen.getByRole('link', { name: 'TRANSCRIPT1.1' }))
      .toHaveAttribute(
        'href',
        '/sequence-viewer/genome-tag?focus=transcript:TRANSCRIPT1'
      );
    const searchParams = {
      genome_ids: ['genome-id'],
      query: 'unknown-region:1-10',
      page: 1,
      per_page: 50
    };
    expect(searchGenes).toHaveBeenCalledExactlyOnceWith(searchParams);
    expect(searchTranscripts).toHaveBeenCalledExactlyOnceWith(searchParams);

    await input.fill(locationAtLimit);
    await userEvent.keyboard('{Enter}');
    await expect
      .element(screen.getByLabelText('Current URL'))
      .toHaveTextContent(
        `/sequence-viewer/genome-tag?focus=location:${locationAtLimit}`
      );
  });
});
