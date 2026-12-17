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
import { configureStore, combineReducers } from '@reduxjs/toolkit';
import { Provider } from 'react-redux';
import { ConfigurationForm } from './TranscriptomicConfiguration';
import transcriptomic, {
  restoreTranscriptomicSelections
} from 'src/content/app/genome-browser/state/transcriptomic/transcriptomicSlice';
import trackSettings from 'src/content/app/genome-browser/state/track-settings/trackSettingsSlice';
import {
  sampleIds,
  trackLabels,
  createTranscriptomicConfiguration,
  genomeId,
  brainRun,
  liverRunA,
  liverRunB,
  liverRunC
} from 'tests/fixtures/transcriptomic';
import type { TranscriptomicConfiguration } from 'src/content/app/genome-browser/state/types/transcriptomic';
import styles from './TranscriptomicConfiguration.module.css';

vi.mock(
  import('src/content/app/genome-browser/services/track-settings/trackSettingsStorageService'),
  async (importOriginal) => ({
    ...(await importOriginal()),
    updateTrackSettingsForGenome: vi.fn().mockResolvedValue(undefined)
  })
);

async function renderForm({
  configuration = createTranscriptomicConfiguration(),
  selectionIds = [],
  ready = true,
  height,
  width
}: {
  configuration?: TranscriptomicConfiguration;
  selectionIds?: string[];
  ready?: boolean;
  height?: number;
  width?: number;
} = {}) {
  const store = configureStore({
    reducer: { browser: combineReducers({ transcriptomic, trackSettings }) }
  });
  store.dispatch(restoreTranscriptomicSelections({ genomeId, selectionIds }));
  const screen = await render(
    <Provider store={store}>
      <div className={styles.panel} style={{ height, width }}>
        <ConfigurationForm
          genomeId={genomeId}
          configuration={configuration}
          selectionIds={selectionIds}
          ready={ready}
        />
      </div>
    </Provider>
  );
  return { screen, store };
}
const maleFilter = () =>
  page
    .getByRole('region', { name: 'Sex filter', exact: true })
    .getByRole('checkbox', { name: /^male\b/ });
const apply = () =>
  page.getByRole('button', { name: 'Apply', exact: true }).click();

beforeEach(() => localStorage.clear());

describe('<ConfigurationForm />', () => {
  it('shows labelled metadata for a run on hover', async () => {
    const configuration = createTranscriptomicConfiguration();
    const run = configuration.selections.find(
      (selection) => selection.selection_id === liverRunA.selection_id
    )!;
    run.metadata.Run = 'RUN1';
    run.metadata.Missing = null;
    await renderForm({ configuration });
    await page.getByRole('button', { name: 'Liver', exact: true }).click();
    await page
      .getByRole('button', {
        name: new RegExp(sampleIds.liverOne, 'i'),
        exact: true
      })
      .click();
    const track = page.getByRole('checkbox', {
      name: trackLabels.liverRunA,
      exact: true
    });
    await track.hover();
    const tooltip = page.getByRole('tooltip');
    await expect
      .element(tooltip.getByText('Track type', { exact: true }))
      .toBeVisible();
    await expect
      .element(tooltip.getByText('Coverage forward', { exact: true }))
      .toBeVisible();
    await expect
      .element(tooltip.getByText('RUN1', { exact: true }))
      .toBeVisible();
    await expect
      .element(tooltip.getByText('Missing', { exact: true }))
      .not.toBeInTheDocument();
    await track.unhover();
    await expect.element(tooltip).not.toBeInTheDocument();
  });

  it('keeps the full aggregate run list scrollable on hover and keyboard focus', async () => {
    const configuration = createTranscriptomicConfiguration();
    const runAccessions = Array.from(
      { length: 64 },
      (_, index) => `SRR123${String(index + 1).padStart(5, '0')}`
    );
    configuration.selections = [
      {
        ...liverRunC,
        metadata: {
          'Track type': 'Splice junction',
          'Track level': 'Aggregate'
        },
        selection_level: 'tissue',
        run_count: runAccessions.length,
        run_accessions: runAccessions
      }
    ];
    configuration.selection_hierarchy = [
      {
        level: 'tissue',
        value: 'Liver',
        display_label: 'Liver',
        selection_ids: [liverRunC.selection_id],
        children: []
      }
    ];
    await renderForm({ configuration });
    await page.getByRole('button', { name: 'Liver', exact: true }).click();
    const track = page.getByRole('checkbox', {
      name: trackLabels.liverRunC,
      exact: true
    });
    const tooltip = page.getByRole('tooltip');

    await track.hover();
    await expect.element(tooltip).toMatchTextContent(/SRR12300064/);
    await tooltip.hover();
    const scrollPane = tooltip.element();
    scrollPane.scrollTop = scrollPane.scrollHeight;
    await expect.poll(() => scrollPane.scrollTop).toBeGreaterThan(0);
    await userEvent.keyboard('{Escape}');
    await expect.element(tooltip).not.toBeInTheDocument();

    await userEvent.keyboard('{Tab}');
    expect(document.activeElement).toBe(track.element());
    await expect.element(tooltip).toBeVisible();
    await userEvent.keyboard('{PageDown}');
    await expect.poll(() => tooltip.element().scrollTop).toBeGreaterThan(0);
    await userEvent.keyboard('{Escape}');
    await expect.element(tooltip).not.toBeInTheDocument();
  });

  it('describes each track level and the available aggregate run counts', async () => {
    const configuration = createTranscriptomicConfiguration();
    const tracks = [
      { track: liverRunA, level: 'Run', runCount: undefined, details: 'Run' },
      {
        track: liverRunB,
        level: 'Aggregate',
        runCount: 1,
        details: 'Aggregate · 1 run'
      },
      {
        track: liverRunC,
        level: 'Aggregate',
        runCount: 6,
        details: 'Aggregate · 6 runs'
      },
      {
        track: brainRun,
        level: 'Aggregate',
        runCount: undefined,
        details: 'Aggregate'
      }
    ];
    configuration.selections = tracks.map(({ track, level, runCount }) => ({
      ...track,
      metadata: { ...track.metadata, 'Track level': level },
      selection_level: level === 'Run' ? 'run' : 'tissue',
      run_count: runCount
    }));
    configuration.selection_hierarchy = [
      {
        level: 'study',
        value: 'test-study',
        display_label: 'Test study',
        selection_ids: configuration.selections.map(
          ({ selection_id }) => selection_id
        ),
        children: []
      }
    ];
    await renderForm({ configuration });
    await page.getByRole('button', { name: 'Test study', exact: true }).click();
    for (const { track, details } of tracks) {
      await expect
        .element(
          page.getByRole('checkbox', { name: track.display_label, exact: true })
        )
        .toHaveAccessibleDescription(details);
    }
  });

  it('shows all track types with no checks and narrows to checked types', async () => {
    await renderForm({
      selectionIds: [liverRunA.selection_id, liverRunB.selection_id]
    });
    const types = page.getByRole('region', {
      name: 'Track type filter',
      exact: true
    });
    const products = [
      'Coverage forward',
      'Coverage reverse',
      'Splice junction',
      'Gene model'
    ];
    for (const name of products) {
      await expect
        .element(types.getByRole('checkbox', { name, exact: true }))
        .not.toBeChecked();
    }
    const clearFilters = page.getByRole('button', { name: 'Clear filters' });
    await expect.element(clearFilters).toBeDisabled();
    await expect
      .element(page.getByRole('status'))
      .toHaveTextContent('2 of 4 total tracks selected');
    const forward = types.getByRole('checkbox', {
      name: 'Coverage forward',
      exact: true
    });
    await forward.click();
    await expect.element(forward).toBeChecked();
    await expect.element(clearFilters).toBeEnabled();
    await expect
      .element(page.getByRole('status'))
      .toHaveTextContent(
        '2 of 4 total tracks selected · Filters hide 3 tracks, including 1 selected'
      );
    await expect
      .element(page.getByRole('button', { name: 'Liver', exact: true }))
      .toHaveAccessibleDescription('1');
    await types
      .getByRole('checkbox', { name: 'Coverage reverse', exact: true })
      .click();
    await expect
      .element(page.getByRole('status'))
      .toHaveTextContent(
        '2 of 4 total tracks selected · Filters hide 2 tracks'
      );
    await maleFilter().click();
    await expect.element(forward).toHaveAccessibleDescription('0');
    await expect.element(forward).toBeChecked();
    await expect
      .element(page.getByRole('status'))
      .toHaveTextContent(
        '2 of 4 total tracks selected · Filters hide 3 tracks, including 1 selected'
      );
    await clearFilters.click();
    for (const name of products) {
      await expect
        .element(types.getByRole('checkbox', { name, exact: true }))
        .not.toBeChecked();
    }
    await expect
      .element(page.getByRole('status'))
      .toHaveTextContent('2 of 4 total tracks selected');
    await forward.click();
    await forward.click();
    await expect.element(clearFilters).toBeDisabled();
    await expect
      .element(page.getByRole('status'))
      .toHaveTextContent('2 of 4 total tracks selected');
  });

  it('keeps Tracks and Filters headers visible while the panel body scrolls', async () => {
    const configuration = createTranscriptomicConfiguration();
    const group = configuration.selection_hierarchy[0];
    configuration.selection_hierarchy = Array.from(
      { length: 30 },
      (_, index) => ({
        ...group,
        value: `group-${index}`,
        display_label: `Group ${index}`
      })
    );
    await renderForm({ configuration, height: 320, width: 1000 });
    const tracksHeader = page
      .getByRole('region', { name: 'Track selections', exact: true })
      .getByText('Tracks', { exact: true })
      .element();
    const filtersHeader = page
      .getByRole('region', { name: 'Selection filters', exact: true })
      .getByText('Filters', { exact: true })
      .element();
    const body = page
      .getByRole('region', { name: 'Tracks and filters', exact: true })
      .element();
    expect(body.scrollHeight).toBeGreaterThan(body.clientHeight);
    body.scrollTop = body.scrollHeight;
    await expect.poll(() => body.scrollTop).toBeGreaterThan(0);
    const bounds = body.getBoundingClientRect();
    for (const header of [tracksHeader, filtersHeader]) {
      const { top, bottom } = header.getBoundingClientRect();
      expect(top).toBeGreaterThanOrEqual(bounds.top - 2);
      expect(bottom).toBeLessThanOrEqual(bounds.bottom + 2);
    }
  });

  it('expands tissues without a selection checkbox and keeps collapsed samples selectable', async () => {
    const configuration = createTranscriptomicConfiguration();
    configuration.selection_hierarchy[1].level = 'Tissue';
    await renderForm({ configuration });
    const liver = page.getByRole('region', {
      name: 'Liver selections',
      exact: true
    });
    const expandLiver = liver.getByRole('button', {
      name: 'Liver',
      exact: true
    });
    await expect.element(expandLiver).toHaveAttribute('aria-expanded', 'false');
    await expect.element(expandLiver).toHaveAccessibleDescription('3');
    await expect
      .element(liver.getByRole('checkbox', { name: 'Liver', exact: true }))
      .not.toBeInTheDocument();
    await expandLiver.click();
    await expect
      .element(page.getByRole('status'))
      .toHaveTextContent('0 of 4 total tracks selected');

    const sampleName = new RegExp(`^${sampleIds.liverOne}$`, 'i');
    const sample = liver.getByRole('checkbox', { name: sampleName });
    const expandSample = liver.getByRole('button', { name: sampleName });
    await expect.element(sample).toHaveAccessibleDescription('2');
    await sample.click();
    await expect
      .element(expandSample)
      .toHaveAttribute('aria-expanded', 'false');
    await expect
      .element(page.getByRole('status'))
      .toHaveTextContent('2 of 4 total tracks selected');

    await expandSample.click();
    await liver
      .getByRole('checkbox', { name: trackLabels.liverRunA, exact: true })
      .click();
    await expect.element(sample).toBePartiallyChecked();
  });

  it('renders direct aggregates before arbitrary child groups and filters each track independently', async () => {
    const configuration = createTranscriptomicConfiguration();
    configuration.selections = [
      {
        ...liverRunC,
        selection_level: 'tissue',
        metadata: { tissue: 'Liver' }
      },
      liverRunA,
      liverRunB
    ];
    configuration.track_count = 3;
    configuration.selection_hierarchy = [
      {
        level: 'study',
        value: 'project-1',
        display_label: 'API Project',
        selection_ids: [liverRunC.selection_id],
        children: [
          {
            level: 'condition',
            value: null,
            display_label: null,
            selection_ids: [],
            children: [
              {
                level: 'batch',
                value: 'batch-1',
                display_label: 'API Batch',
                selection_ids: [liverRunA.selection_id, liverRunB.selection_id],
                children: []
              }
            ]
          }
        ]
      }
    ];
    await renderForm({ configuration });
    const project = page.getByRole('checkbox', {
      name: 'API Project',
      exact: true
    });
    await expect.element(project).toHaveAccessibleDescription('3');
    await project.click();
    await expect
      .element(page.getByRole('status'))
      .toHaveTextContent('3 of 3 total tracks selected');
    await page
      .getByRole('button', { name: 'API Project', exact: true })
      .click();
    await expect
      .element(
        page.getByRole('checkbox', { name: trackLabels.liverRunC, exact: true })
      )
      .toBeChecked();
    await expect
      .element(
        page.getByRole('checkbox', { name: trackLabels.liverRunA, exact: true })
      )
      .not.toBeInTheDocument();
    await page
      .getByRole('button', { name: 'Unspecified condition', exact: true })
      .click();
    const batch = page.getByRole('checkbox', {
      name: 'API Batch',
      exact: true
    });
    await batch.click();
    await expect.element(project).toBePartiallyChecked();
    await expect
      .element(page.getByRole('status'))
      .toHaveTextContent('1 of 3 total tracks selected');
    await page.getByRole('button', { name: 'API Batch', exact: true }).click();
    await page
      .getByRole('checkbox', { name: trackLabels.liverRunA, exact: true })
      .click();
    await maleFilter().click();
    await expect.element(project).toHaveAccessibleDescription('1');
    await expect
      .element(
        page.getByRole('checkbox', { name: trackLabels.liverRunC, exact: true })
      )
      .not.toBeInTheDocument();
    await expect
      .element(page.getByRole('status'))
      .toHaveTextContent(
        '2 of 3 total tracks selected · Filters hide 2 tracks, including 2 selected'
      );
    await page.getByRole('button', { name: 'Clear filters' }).click();
    await expect
      .element(
        page.getByRole('checkbox', { name: trackLabels.liverRunC, exact: true })
      )
      .toBeChecked();
    await expect
      .element(
        page.getByRole('checkbox', { name: trackLabels.liverRunA, exact: true })
      )
      .toBeChecked();
  });

  it('changes only visible selections when toggling a filtered group', async () => {
    await renderForm({
      selectionIds: [liverRunA.selection_id, liverRunB.selection_id]
    });
    const clearFilters = page.getByRole('button', { name: 'Clear filters' });
    const liver = page.getByRole('button', { name: 'Liver', exact: true });
    const sampleName = new RegExp(`^${sampleIds.liverOne}$`, 'i');
    const sample = page.getByRole('checkbox', { name: sampleName });
    await liver.click();
    await maleFilter().click();
    await expect
      .element(page.getByRole('button', { name: 'Brain', exact: true }))
      .not.toBeInTheDocument();
    await expect.element(liver).toHaveAccessibleDescription('1');
    await expect.element(sample).toBeChecked();
    await sample.click();
    await expect
      .element(page.getByRole('status'))
      .toHaveTextContent(
        '1 of 4 total tracks selected · Filters hide 3 tracks, including 1 selected'
      );
    await clearFilters.click();
    await expect.element(liver).toHaveAccessibleDescription('3');
    await expect.element(sample).toBePartiallyChecked();

    await page.getByRole('button', { name: sampleName }).click();
    await expect
      .element(
        page.getByRole('checkbox', {
          name: trackLabels.liverRunA,
          exact: true
        })
      )
      .toBeChecked();
    await expect
      .element(
        page.getByRole('checkbox', {
          name: trackLabels.liverRunB,
          exact: true
        })
      )
      .not.toBeChecked();
  });

  it('clears draft selections without changing filters or applied state', async () => {
    const selectionIds = [liverRunA.selection_id];
    const { store } = await renderForm({ selectionIds });
    await maleFilter().click();
    await page.getByRole('button', { name: 'Clear selections' }).click();
    await expect.element(maleFilter()).toBeChecked();
    await expect
      .element(page.getByRole('status'))
      .toHaveTextContent(
        '0 of 4 total tracks selected · Filters hide 3 tracks'
      );
    expect(store.getState().browser.transcriptomic[genomeId]).toEqual(
      selectionIds
    );
    await apply();
    await expect
      .poll(() => store.getState().browser.transcriptomic[genomeId])
      .toEqual([]);
  });

  it('opens core filter groups and collapses extra filter groups by default', async () => {
    const configuration = createTranscriptomicConfiguration();
    const { core, extra } = configuration.filters;
    configuration.filters = {
      extra: { ...extra, METADATA_SOURCE: [{ value: 'Genebuild', count: 4 }] },
      core
    };
    configuration.selections.forEach((selection) => {
      selection.metadata.METADATA_SOURCE = 'Genebuild';
    });
    configuration.selection_hierarchy[0].display_label = 'brain RNA';
    await renderForm({ configuration });
    const sectionTitles = page
      .getByRole('region', { name: 'Selection filters' })
      .getByText(/^(Core|Extra) filters$/)
      .all();
    expect(sectionTitles.map((title) => title.element().textContent)).toEqual([
      'Core filters',
      'Extra filters'
    ]);
    await expect
      .element(
        page
          .getByRole('region', { name: 'Core filters' })
          .getByRole('region', { name: 'Track type filter', exact: true })
      )
      .toBeVisible();
    await expect
      .element(
        page
          .getByRole('region', { name: 'Extra filters' })
          .getByRole('button', { name: 'Metadata source', exact: true })
      )
      .toHaveAttribute('aria-expanded', 'false');
    await expect
      .element(page.getByRole('button', { name: 'Brain RNA', exact: true }))
      .toBeVisible();
    await expect.element(maleFilter()).toBeVisible();
    const sexToggle = page.getByRole('button', { name: 'Sex', exact: true });
    await expect.element(sexToggle).toHaveAttribute('aria-expanded', 'true');
    const cohort = page.getByRole('region', {
      name: 'Cohort filter',
      exact: true
    });
    const cohortToggle = cohort.getByRole('button', {
      name: 'Cohort',
      exact: true
    });
    await expect
      .element(cohortToggle)
      .toHaveAttribute('aria-expanded', 'false');
    expect(cohort.getByRole('checkbox').all()).toHaveLength(0);
    await cohortToggle.click();
    expect(cohort.getByRole('checkbox').all()).toHaveLength(4);
    await expect.element(maleFilter()).toHaveAccessibleDescription('1');
    await expect
      .element(page.getByRole('searchbox', { name: 'Search filter values' }))
      .toBeVisible();
    await maleFilter().click();
    await sexToggle.click();
    await expect
      .element(page.getByRole('button', { name: 'Clear filters' }))
      .toBeEnabled();
    await sexToggle.click();
    await expect.element(maleFilter()).toBeChecked();
  });

  it('shows five rows before scrolling a longer filter group', async () => {
    const configuration = createTranscriptomicConfiguration();
    for (const value of ['cohort-e', 'cohort-f']) {
      configuration.selections.push({
        ...brainRun,
        selection_id: value,
        metadata: { ...brainRun.metadata, cohort: value },
        track_products: [{ ...brainRun.track_products[0], track_id: value }]
      });
      configuration.selection_hierarchy[0].selection_ids.push(value);
      configuration.filters.extra.cohort.push({ value, count: 1 });
    }
    configuration.track_count = configuration.selections.length;
    await renderForm({ configuration });

    const cohort = page.getByRole('region', {
      name: 'Cohort filter',
      exact: true
    });
    await cohort.getByRole('button', { name: 'Cohort', exact: true }).click();
    const options = cohort.element().querySelector(`.${styles.filterOptions}`)!;
    const fifth = cohort.getByRole('checkbox', { name: 'cohort-e' });
    const sixth = cohort.getByRole('checkbox', { name: 'cohort-f' });
    const { bottom } = options.getBoundingClientRect();
    expect(fifth.element().getBoundingClientRect().bottom).toBeLessThan(bottom);
    expect(sixth.element().getBoundingClientRect().top).toBeGreaterThan(bottom);

    await sixth.click();
    await expect.element(sixth).toBeChecked();
    expect(options.scrollTop).toBeGreaterThan(0);
  });

  it('reveals matches in collapsed groups and restores expansion after searching', async () => {
    await renderForm({ selectionIds: [liverRunB.selection_id] });
    await maleFilter().click();
    const filters = page.getByRole('region', { name: 'Selection filters' });
    const search = filters.getByRole('searchbox', {
      name: 'Search filter values'
    });
    const cohort = filters.getByRole('region', {
      name: 'Cohort filter',
      exact: true
    });
    const cohortToggle = cohort.getByRole('button', {
      name: 'Cohort',
      exact: true
    });
    const sexToggle = filters.getByRole('button', { name: 'Sex', exact: true });
    await cohortToggle.click();
    await cohortToggle.click();
    await sexToggle.click();

    await search.fill('  HOrt-B  ');
    const match = cohort.getByRole('checkbox', {
      name: 'cohort-b',
      exact: true
    });
    await expect.element(match).toHaveAccessibleDescription('1');
    await expect
      .element(filters.getByRole('region', { name: 'Core filters' }))
      .not.toBeInTheDocument();
    await expect
      .element(page.getByRole('status'))
      .toHaveTextContent(
        '1 of 4 total tracks selected · Filters hide 3 tracks'
      );

    await cohortToggle.click();
    await expect.element(match).not.toBeInTheDocument();
    await search.fill('cohort');
    await expect.element(match).toBeVisible();
    await search.fill('male');
    await expect.element(maleFilter()).toBeChecked();
    await search.fill('no matching value');
    await expect
      .element(filters.getByText('No filter values match your search.'))
      .toBeVisible();
    await search.clear();
    await expect
      .element(cohortToggle)
      .toHaveAttribute('aria-expanded', 'false');
    await expect.element(sexToggle).toHaveAttribute('aria-expanded', 'false');
    await sexToggle.click();
    await expect.element(maleFilter()).toBeChecked();
    await expect
      .element(page.getByRole('status'))
      .toHaveTextContent(
        '1 of 4 total tracks selected · Filters hide 3 tracks'
      );
  });

  it('narrows filter choices and counts, supports alternatives, and restores choices on clearing', async () => {
    await renderForm();
    const sex = page.getByRole('region', { name: 'Sex filter', exact: true });
    const tissue = page.getByRole('region', {
      name: 'Tissue filter',
      exact: true
    });
    const cohort = page.getByRole('region', {
      name: 'Cohort filter',
      exact: true
    });
    const female = sex.getByRole('checkbox', { name: 'female', exact: true });
    const unknown = sex.getByRole('checkbox', { name: 'unknown', exact: true });
    await cohort.getByRole('button', { name: 'Cohort', exact: true }).click();
    expect(cohort.getByRole('checkbox').all()).toHaveLength(4);

    await tissue.getByRole('checkbox', { name: 'liver', exact: true }).click();
    await expect.element(unknown).not.toBeInTheDocument();
    expect(cohort.getByRole('checkbox').all()).toHaveLength(3);
    await maleFilter().click();
    // Other groups narrow, but alternatives within sex remain selectable.
    await expect.element(female).toBeVisible();
    await expect.element(female).toHaveAccessibleDescription('2');
    await expect
      .element(tissue.getByRole('checkbox', { name: 'liver', exact: true }))
      .toHaveAccessibleDescription('1');
    expect(cohort.getByRole('checkbox').all()).toHaveLength(1);
    await expect
      .element(cohort.getByRole('checkbox', { name: 'cohort-b', exact: true }))
      .toBeVisible();

    await female.click();
    expect(cohort.getByRole('checkbox').all()).toHaveLength(3);
    await expect
      .element(page.getByRole('status'))
      .toHaveTextContent('0 of 4 total tracks selected · Filters hide 1 track');
    await cohort
      .getByRole('checkbox', { name: 'cohort-b', exact: true })
      .click();
    await expect.element(female).toHaveAccessibleDescription('0');
    await expect
      .element(page.getByRole('status'))
      .toHaveTextContent(
        '0 of 4 total tracks selected · Filters hide 3 tracks'
      );
    await page.getByRole('button', { name: 'Clear filters' }).click();
    expect(cohort.getByRole('checkbox').all()).toHaveLength(4);
    await expect.element(unknown).toBeVisible();
    await expect.element(unknown).toHaveAccessibleDescription('1');
    await expect.element(female).not.toBeChecked();
    await expect
      .element(page.getByRole('status'))
      .toHaveTextContent('0 of 4 total tracks selected');
  });

  it('keeps zero-result filters removable and applies hidden selections', async () => {
    const { store } = await renderForm({
      selectionIds: [liverRunA.selection_id]
    });
    await maleFilter().click();
    const unknown = page
      .getByRole('region', { name: 'Sex filter', exact: true })
      .getByRole('checkbox', { name: 'unknown', exact: true });
    await unknown.click();
    await page
      .getByRole('region', { name: 'Tissue filter', exact: true })
      .getByRole('checkbox', { name: /^brain\b/ })
      .click();
    await unknown.click();
    await expect.element(maleFilter()).toBeChecked();
    await expect.element(maleFilter()).toHaveAccessibleDescription('0');
    await expect
      .element(page.getByRole('region', { name: 'Cohort filter', exact: true }))
      .not.toBeInTheDocument();
    await expect
      .element(page.getByText('No selections match these filters.'))
      .toBeVisible();
    await expect
      .element(page.getByRole('status'))
      .toHaveTextContent(
        '1 of 4 total tracks selected · Filters hide 4 tracks, including 1 selected'
      );
    await expect
      .element(
        page
          .getByRole('region', { name: 'Track selections', exact: true })
          .getByText('Tracks', { exact: true })
      )
      .toBeVisible();
    await apply();
    await expect
      .poll(() => store.getState().browser.transcriptomic[genomeId])
      .toEqual([liverRunA.selection_id]);
    // A checked value with no matches can still be unchecked to recover results.
    await maleFilter().click();
    await expect
      .element(page.getByRole('status'))
      .toHaveTextContent(
        '1 of 4 total tracks selected · Filters hide 3 tracks, including 1 selected'
      );
    await expect
      .element(page.getByRole('region', { name: 'Cohort filter', exact: true }))
      .toBeVisible();
  });

  it('disables Apply until track settings are ready', async () => {
    await renderForm({ ready: false });
    await expect
      .element(page.getByRole('button', { name: 'Apply', exact: true }))
      .toBeDisabled();
  });
});
