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
import { page } from 'vitest/browser';
import { configureStore } from '@reduxjs/toolkit';
import { Provider } from 'react-redux';
import { setupWorker } from 'msw/browser';
import { http, HttpResponse } from 'msw';

import createRootReducer from 'src/root/rootReducer';
import { useAppDispatch } from 'src/store';
import restApiSlice from 'src/shared/state/api-slices/restSlice';
import graphqlApiSlice from 'src/shared/state/api-slices/graphqlApiSlice';
import useGenomeBrowserTracks from 'src/content/app/genome-browser/hooks/useGenomeBrowserTracks';
import { closeDrawer } from 'src/content/app/genome-browser/state/drawer/drawerSlice';
import { setActiveGenomeId } from 'src/content/app/genome-browser/state/browser-general/browserGeneralSlice';
import IndexedDB from 'src/services/indexeddb-service';
import { GB_TRACK_SETTINGS_STORE_NAME } from 'src/content/app/genome-browser/services/track-settings/trackSettingsStorageConstants';
import {
  getTrackSettings,
  saveTrackSettingsForGenome
} from 'src/content/app/genome-browser/services/track-settings/trackSettingsStorageService';
import TrackPanelList from 'src/content/app/genome-browser/components/track-panel/components/track-panel-list/TrackPanelList';
import Drawer from '../../Drawer';
import { buildDefaultRegularTrack } from 'src/content/app/genome-browser/state/track-settings/trackSettingsConstants';
import {
  createTranscriptomicConfiguration,
  genomeId,
  otherGenomeId,
  brainRun,
  liverRunA,
  liverRunB,
  liverSample
} from 'tests/fixtures/transcriptomic';

import type { GenomicTrack } from 'src/content/app/genome-browser/state/types/tracks';
import type { TrackCategoryConfiguration } from 'src/content/app/genome-browser/state/types/track-configuration';

const { tracksApiUrl, browser, toggleTrack, toggleTrackSetting } = vi.hoisted(
  () => ({
    tracksApiUrl: 'http://track-api',
    browser: { switch: vi.fn() },
    toggleTrack: vi.fn(),
    toggleTrackSetting: vi.fn()
  })
);
vi.mock('config', () => ({ default: { tracksApiBaseUrl: tracksApiUrl } }));
vi.mock('src/content/app/genome-browser/hooks/useGenomeBrowser', () => ({
  default: () => ({ genomeBrowser: browser, toggleTrack, toggleTrackSetting })
}));
vi.mock(
  'src/content/app/genome-browser/components/track-panel/components/track-panel-list/track-panel-items/TrackPanelLocationNavigation',
  () => ({ default: () => null })
);

const trackA = liverRunA.track_products[0].track_id;
const trackB = liverRunB.track_products[0].track_id;
const brainTrackId = brainRun.track_products[0].track_id;
const referenceTrack: GenomicTrack = {
  track_id: '10000000-0000-4000-8000-000000000001',
  label: 'Reference sequence',
  type: 'regular',
  additional_info: '',
  description: '',
  sources: [],
  display_order: 0,
  on_by_default: true
};

const otherGenomeTrackId = '20000000-0000-4000-8000-000000000001';
const otherGenomeLabel = 'Other genome gene model';
const otherConfiguration: TrackCategoryConfiguration = {
  genome_id: otherGenomeId,
  track_count: 1,
  selections: [
    {
      ...brainRun,
      display_label: otherGenomeLabel,
      track_products: [
        { ...brainRun.track_products[0], track_id: otherGenomeTrackId }
      ]
    }
  ],
  selection_hierarchy: [
    {
      level: 'tissue',
      value: 'brain',
      display_label: 'Brain',
      selection_ids: [brainRun.selection_id],
      children: []
    }
  ],
  filters: {}
};
const categoryId = 'transcriptomic';
const categoryLabel = 'Transcriptomic data';
const otherCategoryId = 'experimental-data';
const otherCategoryLabel = 'Experimental tracks';
const configurationPath = (genome: string) => `choices/${genome}`;
const configurationUrl = `${tracksApiUrl}/choices/:genomeId`;
const configurationRequest = vi.fn((requestedGenomeId: string) =>
  HttpResponse.json(
    requestedGenomeId === otherGenomeId
      ? otherConfiguration
      : createTranscriptomicConfiguration()
  )
);
const trackRequest = vi.fn(() => new HttpResponse(null, { status: 404 }));

const categoryRequest = vi.fn((genome: string, ids: string[]) => {
  const otherGenome = genome === otherGenomeId;
  const rows = otherGenome
    ? [[otherConfiguration.selections[0], 'Brain'] as const]
    : ([
        [brainRun, 'Brain'],
        [liverRunA, 'Liver'],
        [liverRunB, 'Liver']
      ] as const);

  const trackList = rows.flatMap(([selection, group], display_order) => {
    const [{ track_id, description, sources }] = selection.track_products;
    return ids.includes(track_id)
      ? [
          {
            track_id,
            label: selection.display_label,
            type: 'regular',
            display_order,
            on_by_default: false,
            additional_info: '',
            description,
            sources,
            group: { id: group, label: group }
          }
        ]
      : [];
  });
  return HttpResponse.json({
    track_categories: [
      {
        label: 'Assembly',
        track_category_id: 'assembly',
        type: 'Genomic',
        track_list: [referenceTrack]
      },
      {
        label: otherGenome ? otherCategoryLabel : categoryLabel,
        track_category_id: otherGenome ? otherCategoryId : categoryId,
        configuration_url: configurationPath(genome),
        type: 'Genomic',
        track_list: trackList
      }
    ]
  });
});

const categoriesUrl = `${tracksApiUrl}/track_categories/:genomeId`;
const worker = setupWorker(
  http.get(categoriesUrl, ({ params }) =>
    categoryRequest(String(params.genomeId), [])
  ),
  http.post(categoriesUrl, async ({ request, params }) => {
    const { track_ids } = (await request.json()) as { track_ids: string[] };
    return categoryRequest(String(params.genomeId), track_ids);
  }),
  http.get(configurationUrl, ({ params }) =>
    configurationRequest(String(params.genomeId))
  ),
  http.get(`${tracksApiUrl}/track/:trackId`, trackRequest)
);

function TracksAndDrawer() {
  useGenomeBrowserTracks();
  const dispatch = useAppDispatch();
  return (
    <>
      <aside>
        <TrackPanelList />
      </aside>
      <main>
        <button onClick={() => dispatch(closeDrawer())}>
          Close configuration
        </button>
        <Drawer />
      </main>
    </>
  );
}

const saveTracks = (forGenome: string, trackIds: string[]) =>
  saveTrackSettingsForGenome(forGenome, trackIds.map(buildDefaultRegularTrack));

async function renderBrowser(trackIds?: string[]) {
  if (trackIds) {
    await saveTracks(genomeId, trackIds);
  }
  const store = configureStore({
    reducer: createRootReducer(),
    middleware: (getDefaultMiddleware) =>
      getDefaultMiddleware().concat(
        restApiSlice.middleware,
        graphqlApiSlice.middleware
      )
  });
  store.dispatch(setActiveGenomeId(genomeId));
  const screen = await render(
    <Provider store={store}>
      <TracksAndDrawer />
    </Provider>
  );
  return { store, screen };
}

const sidebar = page.getByRole('complementary');
const configure = (label = categoryLabel) =>
  page.getByRole('button', { name: `Configure ${label}` }).click();
const expandLiver = () =>
  page
    .getByRole('region', { name: 'Liver selections' })
    .getByRole('button', { name: 'Liver', exact: true })
    .click();
const selectSample = () =>
  page.getByRole('checkbox', { name: liverSample }).click();

const apply = async () => {
  await page.getByRole('button', { name: 'Apply', exact: true }).click();
  await expect
    .element(page.getByRole('button', { name: 'Apply', exact: true }))
    .not.toBeInTheDocument();
};
const switched = (trackId: string, isEnabled: boolean) =>
  expect
    .poll(() => toggleTrack.mock.calls)
    .toContainEqual([{ trackId, isEnabled }]);

beforeAll(() => worker.start({ onUnhandledRequest: 'error', quiet: true }));
afterAll(() => worker.stop());
beforeEach(async () => {
  localStorage.clear();
  await IndexedDB.clear(GB_TRACK_SETTINGS_STORE_NAME);
  vi.clearAllMocks();
});
afterEach(() => {
  worker.resetHandlers();
  vi.restoreAllMocks();
});

describe('transcriptomic browser integration', () => {
  it('loads the configuration on Configure and reuses it when applying selections', async () => {
    await renderBrowser();
    await switched(referenceTrack.track_id, true);
    expect(configurationRequest).not.toHaveBeenCalled();
    expect(categoryRequest).toHaveBeenCalledExactlyOnceWith(genomeId, []);

    await configure();
    await expandLiver();
    await selectSample();
    await page.getByRole('checkbox', { name: 'male', exact: true }).click();

    toggleTrack.mockClear();
    await apply();

    await switched(trackA, true);
    await switched(trackB, true);
    await expect
      .element(sidebar.getByText(liverRunA.display_label, { exact: true }))
      .toBeVisible();
    await expect
      .element(sidebar.getByText(liverRunB.display_label, { exact: true }))
      .toBeVisible();
    await expect
      .element(sidebar.getByText(referenceTrack.label, { exact: true }))
      .toBeVisible();
    expect(toggleTrack).not.toHaveBeenCalledWith({
      trackId: referenceTrack.track_id,
      isEnabled: false
    });
    await configure();
    await expect
      .element(page.getByRole('status'))
      .toHaveTextContent('2 of 3 total tracks selected');
    expect(configurationRequest).toHaveBeenCalledExactlyOnceWith(genomeId);
    expect(trackRequest).not.toHaveBeenCalled();
  });

  it('shows the track description and source using cached metadata', async () => {
    await renderBrowser([trackA]);
    await sidebar
      .getByRole('region', { name: 'Liver tracks' })
      .getByRole('button', { name: 'More information' })
      .click();

    const details = page.getByRole('main');
    const {
      description,
      sources: [source]
    } = liverRunA.track_products[0];
    await expect
      .element(details.getByText(description, { exact: true }))
      .toBeVisible();
    await expect
      .element(details.getByRole('link', { name: source.name }))
      .toHaveAttribute('href', source.url);
    await expect
      .element(details.getByText(source.details, { exact: true }))
      .toBeVisible();
    expect(trackRequest).not.toHaveBeenCalled();
    expect(configurationRequest).not.toHaveBeenCalled();
  });

  it('switches off a removed track and clears the remaining tracks on empty Apply', async () => {
    await renderBrowser([trackA, trackB]);
    await switched(trackB, true);
    await configure();
    await expandLiver();
    await page.getByRole('button', { name: liverSample, exact: true }).click();
    await page.getByRole('checkbox', { name: liverRunB.display_label }).click();

    toggleTrack.mockClear();
    await apply();
    await switched(trackB, false);
    expect(await getTrackSettings(genomeId, trackB)).toBeNull();
    expect(toggleTrack).not.toHaveBeenCalledWith({
      trackId: trackA,
      isEnabled: false
    });
    await expect
      .element(sidebar.getByText(liverRunB.display_label, { exact: true }))
      .not.toBeInTheDocument();

    await configure();
    await page.getByRole('button', { name: 'Clear selections' }).click();
    await apply();
    await switched(trackA, false);
    expect(await getTrackSettings(genomeId, trackA)).toBeNull();
    await expect
      .element(sidebar.getByText(liverRunA.display_label, { exact: true }))
      .not.toBeInTheDocument();
  });

  it('restores a hidden track after reload and re-enables it on Apply', async () => {
    const { screen } = await renderBrowser([
      trackA,
      brainTrackId,
      referenceTrack.track_id
    ]);
    await switched(trackA, true);
    await sidebar
      .getByRole('region', { name: 'Liver tracks' })
      .getByRole('button', { name: 'Hide this track' })
      .click();
    await switched(trackA, false);

    await screen.unmount();
    toggleTrack.mockClear();
    categoryRequest.mockClear();
    await renderBrowser();
    await switched(trackA, false);
    await switched(brainTrackId, true);
    expect(categoryRequest).toHaveBeenCalledTimes(1);
    expect(categoryRequest).toHaveBeenCalledWith(
      genomeId,
      expect.arrayContaining([trackA, brainTrackId, referenceTrack.track_id])
    );
    expect(configurationRequest).not.toHaveBeenCalled();
    await expect
      .element(sidebar.getByText(liverRunA.display_label, { exact: true }))
      .toBeVisible();

    await configure();
    await expect
      .element(page.getByRole('status'))
      .toHaveTextContent('2 of 3 total tracks selected');
    await apply();
    await switched(trackA, true);
  });

  it('switches to the track list for the active genome', async () => {
    await saveTracks(otherGenomeId, [otherGenomeTrackId]);
    const { store } = await renderBrowser([trackA]);
    await switched(trackA, true);

    store.dispatch(setActiveGenomeId(otherGenomeId));

    await switched(trackA, false);
    await switched(otherGenomeTrackId, true);
    await expect.element(sidebar.getByText(otherGenomeLabel)).toBeVisible();
    await expect
      .element(sidebar.getByText(liverRunA.display_label, { exact: true }))
      .not.toBeInTheDocument();
    expect(configurationRequest).not.toHaveBeenCalled();
    await configure(otherCategoryLabel);
    await expect
      .element(page.getByRole('status'))
      .toHaveTextContent('1 of 1 total track selected');
    expect(configurationRequest).toHaveBeenCalledExactlyOnceWith(otherGenomeId);
  });

  it('discards unapplied changes when the drawer closes', async () => {
    await renderBrowser();
    await configure();
    await expandLiver();
    await selectSample();
    await page.getByRole('button', { name: 'Close configuration' }).click();

    await configure();

    await expect
      .element(page.getByRole('status'))
      .toHaveTextContent('0 of 3 total tracks selected');
  });

  it('keeps the draft and sends no track switches if Apply fails', async () => {
    await renderBrowser([trackA]);
    await switched(trackA, true);
    await configure();
    await expandLiver();
    await selectSample();
    vi.spyOn(IndexedDB, 'getDB').mockRejectedValue(
      new Error('Storage unavailable')
    );
    toggleTrack.mockClear();

    await page.getByRole('button', { name: 'Apply', exact: true }).click();

    await expect
      .element(page.getByRole('alert'))
      .toHaveTextContent('Could not apply selections. Please try again.');
    await expect
      .element(page.getByRole('status'))
      .toHaveTextContent('2 of 3 total tracks selected');
    expect(toggleTrack).not.toHaveBeenCalled();
  });

  it('shows saved tracks when the configuration drawer fails and offers retry', async () => {
    worker.use(
      http.get(configurationUrl, () => new HttpResponse(null, { status: 404 }))
    );
    await renderBrowser([trackA]);
    await switched(referenceTrack.track_id, true);
    await configure();
    await expect
      .element(page.getByRole('alert'))
      .toMatchTextContent(/Could not load track configuration/);
    const applyButton = page.getByRole('button', {
      name: 'Apply',
      exact: true
    });
    await expect.element(applyButton).toBeDisabled();

    worker.resetHandlers();
    await page.getByRole('button', { name: 'Retry', exact: true }).click();

    await expect.element(applyButton).toBeEnabled();
    await switched(trackA, true);
  });
});
