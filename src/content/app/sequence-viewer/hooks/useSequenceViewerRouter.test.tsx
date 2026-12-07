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
  combineReducers,
  configureStore,
  type Reducer
} from '@reduxjs/toolkit';
import { act, render, screen, waitFor } from '@testing-library/react';
import { Provider } from 'react-redux';
import { createMemoryRouter, RouterProvider } from 'react-router';

import speciesSelectorReducer, {
  deleteSpeciesAndSave,
  updateCommittedSpecies
} from 'src/content/app/species-selector/state/species-selector-general-slice/speciesSelectorGeneralSlice';

import { createSelectedSpecies } from 'tests/fixtures/selected-species';

import { SequenceViewerIdsContextProvider } from '../contexts/SequenceViewerIdsContext';
import { latestRoutesMap } from '../utils/latestRoutes';
import {
  clearPendingActiveGenomeRemoval,
  getPendingActiveGenomeRemoval
} from '../utils/pendingActiveGenomeRemoval';

import useSequenceViewerIds from './useSequenceViewerIds';
import useSequenceViewerRouting from './useSequenceViewerRouter';

import type { RootState } from 'src/store';
import type { CommittedItem } from 'src/content/app/species-selector/types/committedItem';

vi.mock('src/store', async () => {
  const { useDispatch, useSelector } = await import('react-redux');
  return { useAppDispatch: useDispatch, useAppSelector: useSelector };
});

vi.mock('src/shared/state/genome/genomeApiSlice', () => ({
  fetchGenomeSummary: {
    initiate: (slug: string) => async () =>
      slug === 'missing'
        ? { error: { status: 404 } }
        : { data: { genome_id: `uuid-${slug}` } }
  }
}));

vi.mock(
  'src/content/app/sequence-viewer/state/api/sequenceViewerApiSlice',
  () => ({
    fetchGeneInfo: { initiate: () => async () => ({ data: {} }) }
  })
);

vi.mock(
  'src/content/app/genome-browser/state/browser-general/browserGeneralSlice',
  () => ({
    deleteSpeciesInGenomeBrowser: () => () => {}
  })
);

vi.mock(
  'src/content/app/entity-viewer/state/general/entityViewerGeneralSlice',
  () => ({
    deleteGenome: () => () => {}
  })
);

vi.mock(
  'src/content/app/species-selector/services/speciesSelectorStorageService',
  () => ({
    deleteSelectedSpeciesById: vi.fn()
  })
);

vi.mock('src/shared/services/previouslyViewedObjectsStorageService', () => ({
  deletePreviouslyViewedObjectsForGenome: vi.fn()
}));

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

const renderRoute = (url: string, committedGenomes: CommittedItem[] = []) => {
  const reducer = combineReducers({
    speciesSelector: combineReducers({ general: speciesSelectorReducer })
  });
  // The other apps' cleanup thunks are stubbed, so only the species selector is needed.
  const store = configureStore({
    reducer: reducer as unknown as Reducer<RootState>
  });
  store.dispatch(updateCommittedSpecies(committedGenomes));

  const router = createMemoryRouter(
    [
      {
        path: '/sequence-viewer/*',
        element: (
          <SequenceViewerIdsContextProvider>
            <RoutingState />
          </SequenceViewerIdsContextProvider>
        )
      },
      { path: '/genome-selector/manage', element: <div>Manage genomes</div> }
    ],
    { initialEntries: [url] }
  );

  render(
    <Provider store={store}>
      <RouterProvider router={router} />
    </Provider>
  );
  return { router, store };
};

const firstGenome = createSelectedSpecies({
  genome_id: 'uuid-first',
  genome_tag: 'first',
  addedAt: 3
});
const secondGenome = createSelectedSpecies({
  genome_id: 'uuid-second',
  genome_tag: 'second',
  addedAt: 2
});
const thirdGenome = createSelectedSpecies({
  genome_id: 'uuid-third',
  genome_tag: 'third',
  addedAt: 1
});

describe('Sequence Viewer routing', () => {
  beforeEach(() => {
    latestRoutesMap.latestGenomeId = null;
    latestRoutesMap.genomeUrls = {};
    clearPendingActiveGenomeRemoval();
  });

  it('keeps each genome’s saved focus when navigating between genomes', async () => {
    const firstUrl = '/sequence-viewer/first?focus=gene:first-gene';
    const secondUrl = '/sequence-viewer/second?focus=gene:second-gene';
    const { router } = renderRoute(firstUrl);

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

  it.each([
    {
      activeGenome: secondGenome,
      removedGenomes: [secondGenome],
      committedGenomes: [firstGenome, secondGenome, thirdGenome],
      nextGenome: thirdGenome,
      expectedUrl: '/sequence-viewer/third?focus=gene:third-gene'
    },
    {
      activeGenome: secondGenome,
      removedGenomes: [secondGenome, thirdGenome],
      committedGenomes: [firstGenome, secondGenome, thirdGenome],
      nextGenome: firstGenome,
      expectedUrl: '/sequence-viewer/first'
    },
    {
      activeGenome: thirdGenome,
      removedGenomes: [thirdGenome],
      committedGenomes: [firstGenome, secondGenome, thirdGenome],
      nextGenome: secondGenome,
      expectedUrl: '/sequence-viewer/second'
    },
    {
      activeGenome: secondGenome,
      removedGenomes: [secondGenome],
      committedGenomes: [secondGenome],
      nextGenome: null,
      expectedUrl: '/sequence-viewer'
    }
  ])(
    'opens $expectedUrl after deleting the active genome in Manage',
    async ({
      activeGenome,
      removedGenomes,
      committedGenomes,
      nextGenome,
      expectedUrl
    }) => {
      latestRoutesMap.genomeUrls[thirdGenome.genome_id] =
        '/sequence-viewer/third?focus=gene:third-gene';
      const activeUrl = `/sequence-viewer/${activeGenome.genome_tag}?focus=gene:active-gene`;
      const { router, store } = renderRoute(activeUrl, committedGenomes);

      await waitFor(() =>
        expect(latestRoutesMap.latestGenomeId).toBe(activeGenome.genome_id)
      );
      await act(() => router.navigate('/genome-selector/manage'));
      expect(screen.getByText('Manage genomes')).toBeTruthy();

      for (const genome of removedGenomes) {
        store.dispatch(deleteSpeciesAndSave(genome.genome_id));
      }
      expect(latestRoutesMap.latestGenomeId).toBeNull();

      await act(() => router.navigate(-1));
      await waitFor(() => {
        const { pathname, search } = router.state.location;
        expect(pathname + search).toBe(expectedUrl);
        expect(latestRoutesMap.latestGenomeId).toBe(
          nextGenome?.genome_id ?? null
        );
      });
      expect(router.state.historyAction).toBe('REPLACE');
      expect(
        latestRoutesMap.genomeUrls[activeGenome.genome_id]
      ).toBeUndefined();
      expect(getPendingActiveGenomeRemoval()).toBeNull();
    }
  );

  it('switches genomes when the removed genome is added back disabled', async () => {
    const { router, store } = renderRoute('/sequence-viewer/first', [
      firstGenome,
      secondGenome
    ]);

    await waitFor(() =>
      expect(latestRoutesMap.latestGenomeId).toBe(firstGenome.genome_id)
    );
    await act(() => router.navigate('/genome-selector/manage'));
    store.dispatch(deleteSpeciesAndSave(firstGenome.genome_id));
    store.dispatch(
      updateCommittedSpecies([
        { ...firstGenome, isEnabled: false },
        secondGenome
      ])
    );
    await act(() => router.navigate(-1));

    await waitFor(() =>
      expect(router.state.location.pathname).toBe('/sequence-viewer/second')
    );
  });

  it('clears the cached route of an inactive genome and keeps the current view', async () => {
    const firstUrl = '/sequence-viewer/first';
    latestRoutesMap.genomeUrls[secondGenome.genome_id] =
      '/sequence-viewer/second?focus=gene:second-gene';
    const { router, store } = renderRoute(firstUrl, [
      firstGenome,
      secondGenome
    ]);

    await waitFor(() =>
      expect(latestRoutesMap.latestGenomeId).toBe(firstGenome.genome_id)
    );
    act(() => store.dispatch(deleteSpeciesAndSave(secondGenome.genome_id)));

    expect(router.state.location.pathname).toBe(firstUrl);
    expect(latestRoutesMap.latestGenomeId).toBe(firstGenome.genome_id);
    expect(latestRoutesMap.genomeUrls[secondGenome.genome_id]).toBeUndefined();
    expect(getPendingActiveGenomeRemoval()).toBeNull();
  });
});
