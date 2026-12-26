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

import { configureStore } from '@reduxjs/toolkit';
import { Provider } from 'react-redux';
import { createMemoryRouter, RouterProvider, useLocation } from 'react-router';
import { of, Subject } from 'rxjs';
import { page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-react';

import { fetch as observableFetch } from 'src/services/observable-api-service';
import { getGenomicLocationFromString } from 'src/shared/helpers/genomicLocationHelpers';
import genomeReducer from 'src/shared/state/genome/genomeSlice';
import { fetchedHuman1 } from 'tests/fixtures/genome-validation/fetchedGenomes';

import { ActivityViewerIdContext } from 'src/content/app/regulatory-activity-viewer/contexts/ActivityViewerIdContext';
import {
  createGenePayload,
  createOverviewRegionPayload,
  createRegulatoryFeaturePayload
} from 'src/content/app/regulatory-activity-viewer/services/region-data-service/fixtures/mockRegionDataResponse';

import ActivityViewerTopBar from '../activity-viewer-top-bar/ActivityViewerTopBar';
import RegionOverview from './RegionOverview';

import pointerBoxStyles from 'src/shared/components/pointer-box/PointerBox.module.css';

vi.mock('src/services/observable-api-service', () => ({ fetch: vi.fn() }));
vi.mock('static/icons/icon_plus_circle.svg', () => ({ default: () => null }));
vi.mock('static/icons/icon_minus_circle.svg', () => ({ default: () => null }));

const OverviewInContext = ({
  assemblyId = 'assembly',
  showTopBar = false,
  scrollContainerHeight = 0
}: {
  assemblyId?: string;
  showTopBar?: boolean;
  scrollContainerHeight?: number;
}) => {
  const { search } = useLocation();
  const params = new URLSearchParams(search);
  const locationForUrl = params.get('location')!;
  return (
    <ActivityViewerIdContext
      value={{
        activeGenomeId: 'genome',
        assemblyAccessionId: assemblyId,
        genomeIdForUrl: 'genome',
        genomeId: fetchedHuman1.genome_id,
        location: getGenomicLocationFromString(locationForUrl),
        locationForUrl,
        focusGeneId: params.get('focus-gene'),
        isFetchingGenomeId: false,
        isMissingGenomeId: false
      }}
    >
      {showTopBar && <ActivityViewerTopBar />}
      <RegionOverview scrollContainerHeight={scrollContainerHeight} />
    </ActivityViewerIdContext>
  );
};

const createGeneWithExon = (start: number, end: number) =>
  createGenePayload({ start, end, merged_exons: [{ start, end }] });

it('pans across a buffered window and commits the final viewport on release', async () => {
  const firstGene = createGeneWithExon(750_000, 760_000);
  const crossingGene = createGeneWithExon(990_000, 1_010_000);
  const nextGene = createGeneWithExon(1_040_000, 1_050_000);
  const firstSlice = createOverviewRegionPayload({
    genes: { data: [firstGene, crossingGene] }
  });
  const nextSlice = new Subject<typeof firstSlice>();
  const fetch = vi.mocked(observableFetch);
  fetch.mockReturnValueOnce(of(firstSlice)).mockReturnValueOnce(nextSlice);

  const initialSearch = '?location=1:700001-800000&focus-gene=gene';
  const router = createMemoryRouter(
    [{ path: '/', element: <OverviewInContext /> }],
    { initialEntries: [`/${initialSearch}`] }
  );
  const { container } = await render(<RouterProvider router={router} />);
  const getAnnotation = () =>
    container.querySelector('ens-reg-region-annotation');
  await expect.poll(getAnnotation).not.toBeNull();
  const annotation = getAnnotation()!;
  expect(annotation.regionName).toBe('1');
  expect(annotation.regionLength).toBe(firstSlice.region.length);
  expect(annotation.data?.genes).toEqual([firstGene]);
  const firstData = annotation.data;

  annotation.dispatchEvent(
    new CustomEvent('viewport-change', {
      detail: { start: 970_001, end: 1_070_000 }
    })
  );
  await expect.poll(() => annotation.start).toBe(970_001);
  expect(annotation.end).toBe(1_070_000);
  expect(annotation.data).toBe(firstData);
  expect(getAnnotation()).toBe(annotation);
  expect(router.state.location.search).toBe(initialSearch);
  await expect.poll(() => fetch.mock.calls.length).toBe(2);
  expect(
    new URL(fetch.mock.calls[1][0], document.baseURI).searchParams.get(
      'location'
    )
  ).toBe('1:1-2000000');

  const routeChanges = vi.fn();
  const unsubscribe = router.subscribe(routeChanges);
  annotation.dispatchEvent(
    new CustomEvent('viewport-change-end', {
      detail: { start: 980_001, end: 1_080_000 }
    })
  );
  await expect.poll(() => annotation.start).toBe(980_001);
  expect(annotation.end).toBe(1_080_000);
  expect(annotation.data).toBe(firstData);
  const committedSearch = new URLSearchParams(router.state.location.search);
  expect(committedSearch.get('location')).toBe('1:980001-1080000');
  expect(committedSearch.get('focus-gene')).toBe('gene');
  expect(router.state.historyAction).toBe('REPLACE');
  expect(routeChanges).toHaveBeenCalledTimes(1);
  unsubscribe();

  nextSlice.next({
    ...firstSlice,
    genes: { data: [crossingGene, nextGene] }
  });
  nextSlice.complete();
  await expect
    .poll(() => annotation.data?.genes)
    .toEqual([crossingGene, nextGene]);
  await expect
    .poll(() =>
      annotation.shadowRoot?.querySelector(
        `[data-stable-id="${nextGene.stable_id}"]`
      )
    )
    .toBeInstanceOf(SVGGElement);
  expect(getAnnotation()).toBe(annotation);
  expect(fetch).toHaveBeenCalledTimes(2);

  const committedKey = router.state.location.key;
  annotation.dispatchEvent(
    new CustomEvent('viewport-change', {
      detail: { start: 990_001, end: 1_090_000 }
    })
  );
  await expect.poll(() => annotation.start).toBe(990_001);
  annotation.dispatchEvent(
    new CustomEvent('viewport-change-end', {
      detail: { start: 980_001, end: 1_080_000 }
    })
  );
  await expect.poll(() => annotation.start).toBe(980_001);
  expect(router.state.location.key).toBe(committedKey);

  annotation.dispatchEvent(
    new CustomEvent('viewport-change', {
      detail: { start: 990_001, end: 1_090_000 }
    })
  );
  await expect.poll(() => annotation.start).toBe(990_001);
  await router.navigate('/?location=1:975001-1075000');
  await expect.poll(() => annotation.start).toBe(975_001);
  expect(getAnnotation()).toBe(annotation);
  expect(fetch).toHaveBeenCalledTimes(2);
});

it('opens feature popovers at the click and keeps the viewport when focusing a gene', async () => {
  await page.viewport(850, 700);
  const gene = createGenePayload({
    symbol: 'GENE1',
    stable_id: 'ENSG1.2',
    unversioned_stable_id: 'ENSG1',
    start: 735_000,
    end: 750_000,
    merged_exons: [{ start: 735_000, end: 750_000 }]
  });
  const feature = createRegulatoryFeaturePayload({
    id: 'ENSR1',
    start: 799_200,
    end: 799_500,
    extended_start: 799_000,
    extended_end: 799_700
  });
  const payload = createOverviewRegionPayload({
    genes: { data: [gene] },
    regulatory_features: {
      data: [feature],
      feature_types: {
        enhancer: { label: 'Enhancer', color: '#eeeeee', track_index: 0 }
      }
    }
  });
  vi.mocked(observableFetch).mockReturnValueOnce(of(payload));

  const location = '1:700001-800000';
  const path = '/activity-viewer/genome/genome';
  const router = createMemoryRouter(
    [
      {
        path,
        element: (
          <div style={{ width: 900, marginLeft: 100, marginTop: 60 }}>
            <OverviewInContext assemblyId="popover-assembly" />
          </div>
        )
      }
    ],
    { initialEntries: [`${path}?location=${location}`] }
  );
  const store = configureStore({
    reducer: { genome: genomeReducer },
    preloadedState: {
      genome: {
        genomes: { [fetchedHuman1.genome_id]: fetchedHuman1 },
        genomeTagToGenomeIdMap: {}
      }
    }
  });
  const { container } = await render(
    <Provider store={store}>
      <RouterProvider router={router} />
    </Provider>
  );
  const getAnnotation = () =>
    container.querySelector('ens-reg-region-annotation');
  const hitArea = (type: string) =>
    getAnnotation()?.shadowRoot?.querySelector(
      `rect[data-feature-type="${type}"]`
    );
  await expect.poll(() => hitArea('gene')).toBeInstanceOf(SVGRectElement);
  await expect
    .poll(() => hitArea('regulatory-feature'))
    .toBeInstanceOf(SVGRectElement);

  const makeFocus = page.getByRole('button', { name: 'Make focus' });
  await userEvent.click(hitArea('gene')!);
  await expect
    .element(page.getByText(gene.stable_id, { exact: true }))
    .toBeVisible();
  await expect.element(makeFocus).toBeVisible();

  const featureHitArea = hitArea('regulatory-feature')!;
  await userEvent.click(featureHitArea);
  const regulatoryFeatureId = page.getByText(
    `Regulatory feature ${feature.id}`,
    {
      exact: true
    }
  );
  await expect.element(regulatoryFeatureId).toBeVisible();
  await expect.element(page.getByText('Bounds', { exact: true })).toBeVisible();
  const regulationLink = page.getByRole('link', {
    name: 'Regulatory activity'
  });
  await expect
    .element(regulationLink)
    .toHaveAttribute(
      'href',
      'https://regulation.ensembl.org/2025-02/regulatory_features/homo_sapiens/ENSR1'
    );
  await expect.element(makeFocus).not.toBeInTheDocument();
  expect(window.scrollX).toBeGreaterThan(0);
  const featureBox = regulatoryFeatureId
    .element()
    .closest(`.${pointerBoxStyles.pointerBox}`)!;
  const distanceFromFeature =
    featureHitArea.getBoundingClientRect().right -
    featureBox.getBoundingClientRect().right;
  expect(distanceFromFeature).toBeGreaterThan(0);
  expect(distanceFromFeature).toBeLessThan(25);

  await userEvent.keyboard('{Escape}');
  await expect.element(regulatoryFeatureId).not.toBeInTheDocument();

  await userEvent.click(hitArea('gene')!);
  await makeFocus.click();
  const search = new URLSearchParams(router.state.location.search);
  expect(search.get('location')).toBe(location);
  expect(search.get('focus-gene')).toBe(gene.unversioned_stable_id);
  await expect.poll(() => getAnnotation()?.focusGeneId).toBe(gene.stable_id);
  await expect.element(makeFocus).not.toBeInTheDocument();

  await userEvent.click(hitArea('gene')!);
  await expect.element(makeFocus).toBeVisible();
  await userEvent.dragAndDrop(hitArea('gene')!, hitArea('regulatory-feature')!);
  await expect
    .poll(() =>
      new URLSearchParams(router.state.location.search).get('location')
    )
    .not.toBe(location);
  await expect.element(makeFocus).not.toBeInTheDocument();
  await expect.element(regulatoryFeatureId).not.toBeInTheDocument();
});
