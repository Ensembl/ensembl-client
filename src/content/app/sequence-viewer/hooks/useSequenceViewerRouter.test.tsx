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

import { act, render, screen, waitFor } from '@testing-library/react';
import { createMemoryRouter, RouterProvider } from 'react-router';

import { SequenceViewerIdsContextProvider } from '../contexts/SequenceViewerIdsContext';
import { latestRoutesMap } from '../utils/latestRoutes';

import useSequenceViewerIds from './useSequenceViewerIds';
import useSequenceViewerRouting from './useSequenceViewerRouter';

const mockDispatch = vi.hoisted(() => vi.fn());

vi.mock('src/store', () => ({
  useAppDispatch: () => mockDispatch,
  useAppSelector: () => []
}));

vi.mock(
  'src/content/app/species-selector/state/species-selector-general-slice/speciesSelectorGeneralSelectors',
  () => ({ getEnabledCommittedSpecies: vi.fn() })
);

vi.mock('src/shared/state/genome/genomeApiSlice', () => ({
  fetchGenomeSummary: { initiate: (slug: string) => ({ slug }) }
}));

vi.mock(
  'src/content/app/sequence-viewer/state/api/sequenceViewerApiSlice',
  () => ({
    fetchGeneInfo: { initiate: () => ({}) }
  })
);

const RoutingState = () => {
  useSequenceViewerRouting();
  const { isValidating, isMissingGenomeId, genomeId } = useSequenceViewerIds();

  let status = genomeId ?? 'No genome';
  if (isValidating) {
    status = 'Validating';
  } else if (isMissingGenomeId) {
    status = 'Genome not found';
  }

  return <output>{status}</output>;
};

const renderRoute = (url: string) => {
  const router = createMemoryRouter(
    [
      {
        path: '*',
        element: (
          <SequenceViewerIdsContextProvider>
            <RoutingState />
          </SequenceViewerIdsContextProvider>
        )
      }
    ],
    { initialEntries: [url] }
  );

  render(<RouterProvider router={router} />);
  return router;
};

describe('Sequence Viewer routing', () => {
  beforeEach(() => {
    latestRoutesMap.latestGenomeId = null;
    latestRoutesMap.genomeUrls = {};
    mockDispatch.mockImplementation(async ({ slug }: { slug?: string }) => {
      if (slug === 'missing') {
        return { error: { status: 404 } };
      }
      return { data: slug ? { genome_id: `uuid-${slug}` } : {} };
    });
  });

  it('keeps each genome’s saved focus when navigating between genomes', async () => {
    const firstUrl = '/sequence-viewer/first?focus=gene:first-gene';
    const secondUrl = '/sequence-viewer/second?focus=gene:second-gene';
    const router = renderRoute(firstUrl);

    await waitFor(() =>
      expect(latestRoutesMap.genomeUrls['uuid-first']).toBe(firstUrl)
    );
    await act(() => router.navigate(secondUrl));
    await waitFor(() =>
      expect(latestRoutesMap.genomeUrls['uuid-second']).toBe(secondUrl)
    );

    expect(latestRoutesMap.genomeUrls['uuid-first']).toBe(firstUrl);

    await act(() => router.navigate('/sequence-viewer/first'));
    await waitFor(() => {
      const { pathname, search } = router.state.location;
      expect(pathname + search).toBe(firstUrl);
    });
  });

  it('finishes validation when a focused URL names a missing genome', async () => {
    renderRoute('/sequence-viewer/missing?focus=gene:some-gene');

    await waitFor(() => {
      expect(screen.getByRole('status').textContent).toBe('Genome not found');
    });
  });

  it('finishes validation when the focus parameter is empty', async () => {
    renderRoute('/sequence-viewer/first?focus=');

    await waitFor(() => {
      expect(screen.getByRole('status').textContent).toBe('uuid-first');
    });
  });
});
