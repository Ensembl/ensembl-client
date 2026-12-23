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
import { page, userEvent } from 'vitest/browser';
import { combineReducers, configureStore } from '@reduxjs/toolkit';
import { Provider } from 'react-redux';

import { ConfigurationForm } from './TrackConfiguration';
import ConfigurationFilter from './ConfigurationFilter';
import trackSettings from 'src/content/app/genome-browser/state/track-settings/trackSettingsSlice';
import {
  brainRun,
  createTranscriptomicConfiguration,
  genomeId,
  liverRunA,
  liverSample
} from 'tests/fixtures/transcriptomic';

import type { TrackCategoryConfiguration } from 'src/content/app/genome-browser/state/types/track-configuration';

import styles from './TrackConfiguration.module.css';

async function renderForm({
  configuration = createTranscriptomicConfiguration(),
  ready = true,
  height
}: {
  configuration?: TrackCategoryConfiguration;
  ready?: boolean;
  height?: number;
} = {}) {
  const store = configureStore({
    reducer: { browser: combineReducers({ trackSettings }) }
  });
  await render(
    <Provider store={store}>
      <div className={styles.panel} style={{ height, width: 1000 }}>
        <ConfigurationForm
          genomeId={genomeId}
          categoryId="transcriptomic"
          title="Transcriptomic data"
          configuration={configuration}
          trackIds={[]}
          ready={ready}
        />
      </div>
    </Provider>
  );
}

const sexFilter = (value: string) =>
  page
    .getByRole('region', { name: 'Sex filter', exact: true })
    .getByRole('checkbox', { name: value, exact: true });

describe('<ConfigurationForm />', () => {
  it('changes only matching tracks when toggling a sample under a filter', async () => {
    await renderForm();
    const liver = page.getByRole('region', { name: 'Liver selections' });
    await expect
      .element(liver.getByRole('checkbox', { name: 'Liver', exact: true }))
      .not.toBeInTheDocument();
    await liver.getByRole('button', { name: 'Liver', exact: true }).click();

    const sample = liver.getByRole('checkbox', { name: liverSample });
    await sample.click();
    await expect
      .element(liver.getByRole('button', { name: liverSample }))
      .toHaveAttribute('aria-expanded', 'false');
    await sexFilter('male').click();
    await sample.click();
    await expect
      .element(page.getByRole('status'))
      .toHaveTextContent(
        '1 of 3 total tracks selected · Filters hide 2 tracks, including 1 selected'
      );

    await page.getByRole('button', { name: 'Clear filters' }).click();
    await expect.element(sample).toBePartiallyChecked();
    await liver.getByRole('button', { name: liverSample }).click();
    await expect
      .element(liver.getByRole('checkbox', { name: liverRunA.display_label }))
      .toBeChecked();
  });

  it('keeps checked filter values available when no tracks match', async () => {
    await renderForm();
    await sexFilter('male').click();
    await sexFilter('unknown').click();
    await page
      .getByRole('region', { name: 'Tissue filter' })
      .getByRole('checkbox', { name: 'Brain' })
      .click();
    await sexFilter('unknown').click();

    await expect
      .element(page.getByText('No selections match these filters.'))
      .toBeVisible();
    await expect.element(sexFilter('male')).toHaveAccessibleDescription('0');
    await sexFilter('male').click();
    await expect
      .element(page.getByRole('button', { name: 'Brain', exact: true }))
      .toBeVisible();
  });

  it('shows core filters first and finds values in collapsed extra filters', async () => {
    await renderForm();
    const filters = page.getByRole('region', { name: 'Selection filters' });
    expect(
      filters
        .getByText(/^(Core|Extra) filters$/)
        .all()
        .map((title) => title.element().textContent)
    ).toEqual(['Core filters', 'Extra filters']);

    const cohort = filters.getByRole('button', { name: 'Cohort', exact: true });
    await expect.element(cohort).toHaveAttribute('aria-expanded', 'false');
    await sexFilter('male').click();
    const search = filters.getByRole('searchbox', {
      name: 'Search filter values'
    });

    await search.fill('  HORT B  ');
    await expect
      .element(filters.getByRole('checkbox', { name: 'Cohort B' }))
      .toBeVisible();
    await search.clear();
    await expect.element(cohort).toHaveAttribute('aria-expanded', 'false');
    await expect.element(sexFilter('male')).toBeChecked();
  });

  it('shows aggregate run details and lets keyboard users scroll through them', async () => {
    const configuration = createTranscriptomicConfiguration();
    const runAccessions = Array.from(
      { length: 64 },
      (_, index) => `SRR${10_000_000 + index}`
    );
    configuration.selections = [
      {
        ...brainRun,
        metadata: { ...brainRun.metadata, 'Track level': 'Aggregate' },
        selection_level: 'tissue',
        display_detail: 'Aggregate · 64 runs',
        run_count: runAccessions.length,
        run_accessions: runAccessions
      }
    ];
    configuration.selection_hierarchy = configuration.selection_hierarchy.slice(
      0,
      1
    );
    configuration.track_count = 1;
    await renderForm({ configuration });

    await page.getByRole('button', { name: 'Brain', exact: true }).click();
    const track = page.getByRole('checkbox', { name: brainRun.display_label });
    await expect
      .element(track)
      .toHaveAccessibleDescription('Aggregate · 64 runs');

    await track.hover();
    const tooltip = page.getByRole('tooltip');
    await expect.element(tooltip.getByText('Contributing runs')).toBeVisible();
    expect(tooltip.element().textContent).toContain(runAccessions.at(-1));
    await userEvent.keyboard('{Escape}');
    await expect.element(tooltip).not.toBeInTheDocument();

    await userEvent.keyboard('{Tab}');
    await expect.element(track).toHaveFocus();
    await expect.element(tooltip).toBeVisible();
    await userEvent.keyboard('{PageDown}');
    await expect.poll(() => tooltip.element().scrollTop).toBeGreaterThan(0);
  });

  it('keeps pane titles visible while the list scrolls', async () => {
    await renderForm({ height: 190 });
    const body = page
      .getByRole('region', { name: 'Tracks and filters' })
      .element();
    body.scrollTop = body.scrollHeight;
    await expect.poll(() => body.scrollTop).toBeGreaterThan(0);

    const bounds = body.getBoundingClientRect();
    for (const title of ['Tracks', 'Filters']) {
      const { top, bottom } = page
        .getByText(title, { exact: true })
        .element()
        .getBoundingClientRect();
      expect(top).toBeGreaterThanOrEqual(bounds.top);
      expect(bottom).toBeLessThanOrEqual(bounds.bottom);
    }
  });

  it('disables Apply while track settings are loading', async () => {
    await renderForm({ ready: false });
    await expect
      .element(page.getByRole('button', { name: 'Apply' }))
      .toBeDisabled();
  });
});

it('allows reaching a filter value beyond the first five rows', async () => {
  const onChange = vi.fn();
  const options = Array.from({ length: 6 }, (_, index) => ({
    value: `Cohort ${index + 1}`,
    count: 1
  }));
  const screen = await render(
    <ConfigurationFilter
      label="Cohort"
      options={options}
      selectedValues={[]}
      expanded={true}
      disabled={false}
      onToggle={() => {}}
      onChange={onChange}
    />
  );

  const list = screen.baseElement.querySelector<HTMLElement>(
    `.${styles.filterOptions}`
  )!;
  const fifth = screen.getByRole('checkbox', { name: 'Cohort 5' });
  const last = screen.getByRole('checkbox', { name: 'Cohort 6' });
  const { bottom } = list.getBoundingClientRect();
  expect(fifth.element().getBoundingClientRect().bottom).toBeLessThanOrEqual(
    bottom
  );
  expect(last.element().getBoundingClientRect().top).toBeGreaterThanOrEqual(
    bottom
  );

  await last.click();
  expect(list.scrollTop).toBeGreaterThan(0);
  expect(onChange).toHaveBeenCalledWith(['Cohort 6']);
});
