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

import type { ReactNode } from 'react';
import { configureStore } from '@reduxjs/toolkit';
import { render } from '@testing-library/react';
import { Provider } from 'react-redux';
import { MemoryRouter } from 'react-router';
import set from 'lodash/fp/set';

import createRootReducer from 'src/root/rootReducer';

import { createMockBrowserState } from 'tests/fixtures/browser';

import { BrowserImage } from './BrowserImage';

import MockGenomeBrowser from 'tests/mocks/mockGenomeBrowser';

const mockGenomeBrowser = vi.fn(() => new MockGenomeBrowser() as any);
const mockGenomeBrowserService = vi.fn();
const mockActivateGenomeBrowser = vi.fn().mockResolvedValue(undefined);
const mockClearGenomeBrowser = vi.fn();

vi.mock('src/content/app/genome-browser/hooks/useGenomeBrowser', () => ({
  default: () => ({
    genomeBrowser: mockGenomeBrowser(),
    genomeBrowserService: mockGenomeBrowserService(),
    activateGenomeBrowser: mockActivateGenomeBrowser,
    clearGenomeBrowser: mockClearGenomeBrowser
  })
}));

vi.mock('../browser-cog/BrowserCogList', () => ({
  default: () => <div id="browserCogList" />
}));

vi.mock('../browser-track-legend/BrowserTrackLegend', () => ({
  default: () => null
}));

vi.mock('src/content/app/genome-browser/components/zmenu', () => ({
  ZmenuController: () => <div id="zmenuController" />
}));

vi.mock('src/shared/components/loader', () => ({
  CircleLoader: () => <div id="circleLoader" />
}));

vi.mock('src/shared/components/overlay/Overlay', () => ({
  default: () => <div id="overlay" />
}));

vi.mock(
  'src/content/app/genome-browser/hooks/useGenomeBrowserPosition',
  () => ({
    default: vi.fn()
  })
);

const mockState = createMockBrowserState();

const renderComponent = (state: typeof mockState = mockState) => {
  const store = configureStore({
    reducer: createRootReducer(),
    preloadedState: state as any
  });

  const Wrapper = ({ children }: { children: ReactNode }) => (
    <MemoryRouter>
      <Provider store={store}>{children}</Provider>
    </MemoryRouter>
  );

  return render(<BrowserImage />, { wrapper: Wrapper });
};

describe('<BrowserImage />', () => {
  beforeEach(() => {
    // running this in before each, because it looks that
    // afterEach completes before cleanup functions called at component's unmounting get executed
    vi.resetAllMocks();
    mockActivateGenomeBrowser.mockResolvedValue(undefined);
  });

  describe('rendering', () => {
    it('renders loader if browser is not activated', () => {
      mockGenomeBrowser.mockReturnValue(undefined);
      const { container } = renderComponent();
      expect(container.querySelector('#circleLoader')).toBeTruthy();
    });

    it('renders browser cog list', () => {
      const { container } = renderComponent();
      expect(container.querySelector('#browserCogList')).toBeTruthy();
    });

    it('renders zmenu controller', () => {
      const { container } = renderComponent();
      expect(container.querySelector('#zmenuController')).toBeTruthy();
    });

    it('has an overlay on top when disabled', () => {
      const { container } = renderComponent(
        set('browser.browserGeneral.regionEditorActive', true, mockState)
      );
      expect(container.querySelector('#overlay')).toBeTruthy();
    });
  });

  describe('unmounting', () => {
    it('runs cleanup code to unregister the unmounted DOM node with genome browser', () => {
      expect(mockClearGenomeBrowser).not.toHaveBeenCalled();
      const { unmount } = renderComponent();
      unmount();
      expect(mockClearGenomeBrowser).toHaveBeenCalled();
    });
  });

  it('keeps the stage mounted when activation publishes the browser instance', () => {
    mockGenomeBrowser.mockReturnValue(undefined);
    const { container, rerender, unmount } = renderComponent();
    const stage = container.querySelector('.browserStage');

    expect(mockActivateGenomeBrowser).toHaveBeenCalledExactlyOnceWith({
      container: stage
    });

    mockGenomeBrowser.mockReturnValue(new MockGenomeBrowser());
    rerender(<BrowserImage />);

    expect(container.querySelector('.browserStage')).toBe(stage);
    expect(mockActivateGenomeBrowser).toHaveBeenCalledTimes(1);
    expect(mockClearGenomeBrowser).not.toHaveBeenCalled();

    unmount();
    expect(mockClearGenomeBrowser).toHaveBeenCalledOnce();
  });

  it('replaces error subscriptions when the service changes independently of the browser', () => {
    mockGenomeBrowser.mockReturnValue(new MockGenomeBrowser());
    const firstUnsubscribe = vi.fn();
    const firstSubscribe = vi.fn(() => ({ unsubscribe: firstUnsubscribe }));
    mockGenomeBrowserService.mockReturnValue({ subscribe: firstSubscribe });
    const { rerender, unmount } = renderComponent();

    const nextUnsubscribe = vi.fn();
    const nextSubscribe = vi.fn(() => ({ unsubscribe: nextUnsubscribe }));
    mockGenomeBrowserService.mockReturnValue({ subscribe: nextSubscribe });
    rerender(<BrowserImage />);

    expect(firstUnsubscribe).toHaveBeenCalledTimes(2);
    expect(nextSubscribe).toHaveBeenCalledWith(
      'out-of-date',
      expect.any(Function)
    );
    expect(nextSubscribe).toHaveBeenCalledWith('error', expect.any(Function));

    unmount();
    expect(nextUnsubscribe).toHaveBeenCalledTimes(2);
  });
});
