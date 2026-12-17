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

import { useState } from 'react';
import { useAppDispatch, useAppSelector } from 'src/store';
import useResolvedGenomeTracks from 'src/content/app/genome-browser/hooks/useResolvedGenomeTracks';
import { applyTranscriptomicSelections } from 'src/content/app/genome-browser/state/transcriptomic/transcriptomicSlice';
import { changeDrawerViewForGenome } from 'src/content/app/genome-browser/state/drawer/drawerSlice';
import { hasTrackSettingsForCategories } from 'src/content/app/genome-browser/state/track-settings/trackSettingsSelectors';
import {
  filterTranscriptomicSelections,
  getTranscriptomicFilterOptions,
  groupTranscriptomicSelectionHierarchy,
  resolveTranscriptomicTracks,
  toggleSelectionIds,
  type TranscriptomicSelectionGroup
} from 'src/content/app/genome-browser/helpers/transcriptomic';
import type {
  TranscriptomicConfiguration as Configuration,
  TranscriptomicFilters
} from 'src/content/app/genome-browser/state/types/transcriptomic';
import TextButton from 'src/shared/components/text-button/TextButton';
import { PrimaryButton } from 'src/shared/components/button/Button';
import ShadedInput from 'src/shared/components/input/ShadedInput';
import SidebarLoader from 'src/shared/components/loader/SidebarLoader';
import ConfigurationGroup from './ConfigurationGroup';
import ConfigurationOption from './ConfigurationOption';
import ConfigurationFilter from './ConfigurationFilter';
import styles from './TranscriptomicConfiguration.module.css';

export default function TranscriptomicConfiguration({
  genomeId
}: {
  genomeId: string;
}) {
  const { configurationQuery, selectionIds, currentData } =
    useResolvedGenomeTracks(genomeId);
  const settings = useAppSelector(
    (state) =>
      state.browser.trackSettings[genomeId]?.settingsForIndividualTracks
  );
  const { currentData: configuration, isError, refetch } = configurationQuery;
  const ready = hasTrackSettingsForCategories(currentData, settings);

  return (
    <div className={styles.panel}>
      {isError && (
        <div role="alert">
          Could not load transcriptomic configuration.{' '}
          <TextButton onClick={() => refetch()}>Retry</TextButton>
        </div>
      )}
      {configuration && selectionIds ? (
        <ConfigurationForm
          genomeId={genomeId}
          configuration={configuration}
          selectionIds={selectionIds}
          ready={ready && !isError}
        />
      ) : (
        <>
          <header className={styles.header}>
            <div className={styles.drawerTitle}>Transcriptomic tracks</div>
            <div className={styles.actions}>
              <PrimaryButton disabled>Apply</PrimaryButton>
            </div>
          </header>
          {!isError && <SidebarLoader />}
        </>
      )}
    </div>
  );
}

export function ConfigurationForm({
  genomeId,
  configuration,
  selectionIds,
  ready
}: {
  genomeId: string;
  configuration: Configuration;
  selectionIds: string[];
  ready: boolean;
}) {
  const dispatch = useAppDispatch();
  const [draft, setDraft] = useState(selectionIds);
  const [filters, setFilters] = useState<TranscriptomicFilters>({});
  const hasFilters = Object.values(filters).some((values) => values.length > 0);
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});
  const [pending, setPending] = useState(false);
  const [error, setError] = useState(false);
  const matching = filterTranscriptomicSelections(
    configuration.selections,
    filters
  );
  const selected = new Set(draft);
  const selectedTracks = resolveTranscriptomicTracks(
    configuration.selections,
    draft
  );
  const visibleTrackIds = hasFilters
    ? new Set(
        matching.flatMap(({ track_products }) =>
          track_products.map(({ track_id }) => track_id)
        )
      )
    : null;
  const totalTrackCount = configuration.track_count;
  const hiddenCount = visibleTrackIds
    ? totalTrackCount - visibleTrackIds.size
    : 0;
  const hiddenSelectedCount = visibleTrackIds
    ? selectedTracks.filter(({ track_id }) => !visibleTrackIds.has(track_id))
        .length
    : 0;
  const groups = groupTranscriptomicSelectionHierarchy(
    matching,
    configuration.selection_hierarchy
  );
  const filterOptions = getTranscriptomicFilterOptions(configuration, filters);

  const toggle = (ids: string[], checked: boolean) =>
    setDraft((current) => toggleSelectionIds(current, ids, checked));
  const toggleExpanded = (key: string) =>
    setExpanded((current) => ({ ...current, [key]: !current[key] }));

  const apply = async () => {
    setPending(true);
    setError(false);
    try {
      const applied = await dispatch(
        applyTranscriptomicSelections({
          genomeId,
          selectionIds: draft,
          // Keep the full catalogue so the state manager can disable removed runs.
          selections: configuration.selections
        })
      ).unwrap();
      setDraft(applied.selectionIds);
      dispatch(changeDrawerViewForGenome({ genomeId, drawerView: null }));
    } catch {
      setError(true);
    } finally {
      setPending(false);
    }
  };

  return (
    <>
      <header className={styles.header}>
        <div className={styles.drawerTitle}>Transcriptomic tracks</div>
        <div className={styles.actions}>
          <PrimaryButton disabled={!ready || pending} onClick={apply}>
            {pending ? 'Applying…' : 'Apply'}
          </PrimaryButton>
          <p role="status" className={styles.status}>
            {selectedTracks.length} of {totalTrackCount} total{' '}
            {totalTrackCount === 1 ? 'track' : 'tracks'} selected
            {hiddenCount > 0 && (
              <>
                {' · Filters hide '}
                {hiddenCount} {hiddenCount === 1 ? 'track' : 'tracks'}
                {hiddenSelectedCount > 0 &&
                  `, including ${hiddenSelectedCount} selected`}
              </>
            )}
          </p>
        </div>
      </header>
      {error && (
        <p role="alert">Could not apply selections. Please try again.</p>
      )}
      <div
        className={styles.columns}
        role="region"
        aria-label="Tracks and filters"
      >
        <section aria-label="Track selections">
          <div className={styles.sectionHeader}>
            <div className={styles.sectionTitle}>Tracks</div>
            <TextButton
              disabled={pending || !draft.length}
              onClick={() => setDraft([])}
            >
              Clear selections
            </TextButton>
          </div>
          {!configuration.selections.length ? (
            <p>No transcriptomic selections are available.</p>
          ) : (
            !matching.length && <p>No selections match these filters.</p>
          )}
          <SelectionGroups
            groups={groups}
            selected={selected}
            expanded={expanded}
            pending={pending}
            onToggleExpanded={toggleExpanded}
            onChange={toggle}
          />
        </section>
        <SelectionFilters
          options={filterOptions}
          filters={filters}
          hasFilters={hasFilters}
          pending={pending}
          onChange={setFilters}
        />
      </div>
    </>
  );
}

function SelectionFilters({
  options,
  filters,
  hasFilters,
  pending,
  onChange
}: {
  options: Configuration['filters'];
  filters: TranscriptomicFilters;
  hasFilters: boolean;
  pending: boolean;
  onChange: (filters: TranscriptomicFilters) => void;
}) {
  const [searchValue, setSearchValue] = useState('');
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});
  const [searchExpanded, setSearchExpanded] = useState<Record<string, boolean>>(
    {}
  );
  const search = searchValue.trim().toLowerCase();
  const groupExpansion = search ? searchExpanded : expanded;
  const setGroupExpansion = search ? setSearchExpanded : setExpanded;
  const { core, extra, ...otherOptions } = options;
  const categories = Object.entries({ core, extra, ...otherOptions })
    .map(([category, fields]) => ({
      category,
      fields: Object.entries(fields ?? {})
        .map(([name, values]) => ({
          name,
          values: values.filter(({ value }) =>
            value.toLowerCase().includes(search)
          )
        }))
        .filter(({ values }) => values.length)
    }))
    .filter(({ fields }) => fields.length);

  return (
    <section aria-label="Selection filters" className={styles.filtersPane}>
      <div className={styles.sectionHeader}>
        <div className={styles.sectionTitle}>Filters</div>
        <TextButton
          disabled={pending || !hasFilters}
          onClick={() => onChange({})}
        >
          Clear filters
        </TextButton>
        <ShadedInput
          className={styles.filterSearch}
          type="search"
          role="searchbox"
          aria-label="Search filter values"
          placeholder="Search filter values"
          value={searchValue}
          disabled={pending}
          onInput={(event) => {
            setSearchValue(event.currentTarget.value);
            setSearchExpanded({});
          }}
        />
      </div>
      {search && !categories.length && (
        <p>No filter values match your search.</p>
      )}
      {categories.map(({ category, fields }) => {
        const label = `${category.charAt(0).toUpperCase()}${category.slice(1)} filters`;
        return (
          <section key={category} aria-label={label}>
            <div className={styles.filterCategoryTitle}>{label}</div>
            <div className={styles.filterGroups}>
              {fields.map(({ name, values }) => {
                const key = JSON.stringify([category, name]);
                const defaultExpanded = !!search || category !== 'extra';
                const isExpanded = groupExpansion[key] ?? defaultExpanded;
                return (
                  <ConfigurationFilter
                    key={key}
                    label={name.replaceAll('_', ' ').toLowerCase()}
                    options={values}
                    selectedValues={filters[name] ?? []}
                    expanded={isExpanded}
                    disabled={pending}
                    onToggle={() =>
                      setGroupExpansion((current) => ({
                        ...current,
                        [key]: !(current[key] ?? defaultExpanded)
                      }))
                    }
                    onChange={(values) =>
                      onChange({ ...filters, [name]: values })
                    }
                  />
                );
              })}
            </div>
          </section>
        );
      })}
    </section>
  );
}

function SelectionGroups({
  groups,
  selected,
  expanded,
  pending,
  onToggleExpanded,
  onChange
}: {
  groups: TranscriptomicSelectionGroup[];
  selected: Set<string>;
  expanded: Record<string, boolean>;
  pending: boolean;
  onToggleExpanded: (key: string) => void;
  onChange: (ids: string[], checked: boolean) => void;
}) {
  return groups.map((group) => (
    <ConfigurationGroup
      key={group.key}
      kind="selections"
      label={group.label}
      count={group.trackIds.length}
      expanded={expanded[group.key] ?? false}
      onToggle={() => onToggleExpanded(group.key)}
      selection={
        group.level.toLowerCase() === 'tissue'
          ? undefined
          : {
              ids: group.selectionIds,
              selected,
              disabled: pending,
              onChange
            }
      }
    >
      {group.selections.length > 0 && (
        <div className={styles.selections}>
          {group.selections.map((selection) => {
            const level = selection.metadata['Track level'];
            const runCount = selection.run_count;
            const details =
              level === 'Aggregate' && runCount !== undefined
                ? `${level} · ${runCount} ${runCount === 1 ? 'run' : 'runs'}`
                : (level ?? undefined);

            return (
              <ConfigurationOption
                key={selection.selection_id}
                details={details}
                metadata={selection.metadata}
                runAccessions={selection.run_accessions}
                label={selection.display_label}
                checked={selected.has(selection.selection_id)}
                disabled={pending}
                onChange={(checked) =>
                  onChange([selection.selection_id], checked)
                }
              />
            );
          })}
        </div>
      )}
      {group.children.length > 0 && (
        <div className={styles.childGroups}>
          <SelectionGroups
            groups={group.children}
            selected={selected}
            expanded={expanded}
            pending={pending}
            onToggleExpanded={onToggleExpanded}
            onChange={onChange}
          />
        </div>
      )}
    </ConfigurationGroup>
  ));
}
