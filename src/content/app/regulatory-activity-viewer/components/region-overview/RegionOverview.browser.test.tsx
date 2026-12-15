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

import { createMemoryRouter, RouterProvider, useLocation } from 'react-router';
import { of, Subject } from 'rxjs';
import { render } from 'vitest-browser-react';

import { fetch as observableFetch } from 'src/services/observable-api-service';
import { getGenomicLocationFromString } from 'src/shared/helpers/genomicLocationHelpers';

import { ActivityViewerIdContext } from 'src/content/app/regulatory-activity-viewer/contexts/ActivityViewerIdContext';
import {
  createGenePayload,
  createOverviewRegionPayload
} from 'src/content/app/regulatory-activity-viewer/services/region-data-service/fixtures/mockRegionDataResponse';

import RegionOverview from './RegionOverview';

vi.mock('src/services/observable-api-service', () => ({ fetch: vi.fn() }));
vi.mock('static/icons/icon_plus_circle.svg', () => ({ default: () => null }));
vi.mock('static/icons/icon_minus_circle.svg', () => ({ default: () => null }));

const OverviewInContext = () => {
  const { search } = useLocation();
  const params = new URLSearchParams(search);
  const locationForUrl = params.get('location')!;
  return (
    <ActivityViewerIdContext
      value={{
        activeGenomeId: 'genome',
        assemblyAccessionId: 'assembly',
        assemblyName: null,
        location: getGenomicLocationFromString(locationForUrl),
        locationForUrl,
        isFetchingGenomeId: false,
        isMissingGenomeId: false
      }}
    >
      <RegionOverview />
    </ActivityViewerIdContext>
  );
};

const createGeneWithExon = (start: number, end: number) =>
  createGenePayload({ start, end, merged_exons: [{ start, end }] });

test('pans across a buffered window and commits the final viewport on release', async () => {
  const firstGene = createGeneWithExon(750_000, 760_000);
  const crossingGene = createGeneWithExon(990_000, 1_010_000);
  const nextGene = createGeneWithExon(1_040_000, 1_050_000);
  const firstSlice = createOverviewRegionPayload({
    genes: { data: [firstGene, crossingGene] }
  });
  const nextSlice = new Subject<typeof firstSlice>();
  const fetch = vi.mocked(observableFetch);
  fetch.mockReturnValueOnce(of(firstSlice)).mockReturnValueOnce(nextSlice);

  const initialSearch = '?location=1:700001-800000&focus-gene=gene&extra=a%26b';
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
  expect(committedSearch.get('extra')).toBe('a&b');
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
