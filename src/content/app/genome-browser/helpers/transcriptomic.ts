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

import type {
  TranscriptomicSelection,
  TranscriptomicConfiguration,
  TranscriptomicFilters,
  TranscriptomicHierarchyNode
} from 'src/content/app/genome-browser/state/types/transcriptomic';
import type { GenomicTrack } from 'src/content/app/genome-browser/state/types/tracks';

export const resolveTranscriptomicTracks = (
  selections: TranscriptomicSelection[],
  trackIds: string[]
): GenomicTrack[] => {
  const selected = new Set(trackIds);
  return selections
    .filter(({ track_products: [product] }) => selected.has(product.track_id))
    .map(
      (
        { display_label, track_products: [{ track_id, description, sources }] },
        index
      ) => ({
        track_id,
        label: display_label,
        type: 'regular',
        additional_info: '',
        description,
        sources,
        on_by_default: true,
        display_order: index
      })
    );
};

export const groupTranscriptomicTracks = (
  tracks: GenomicTrack[],
  configuration: TranscriptomicConfiguration
) => {
  const remaining = new Map(tracks.map((track) => [track.track_id, track]));
  return groupTranscriptomicSelectionHierarchy(
    configuration.selections,
    configuration.selection_hierarchy
  )
    .map((group) => ({
      key: group.key,
      label: group.label,
      tracks: group.trackIds.flatMap((id) => {
        const track = remaining.get(id);
        remaining.delete(id);
        return track ? [track] : [];
      })
    }))
    .filter((group) => group.tracks.length);
};

export const filterTranscriptomicSelections = (
  selections: TranscriptomicSelection[],
  filters: TranscriptomicFilters
) =>
  selections.filter(({ metadata }) =>
    Object.entries(filters).every(
      ([key, values]) =>
        !values.length ||
        values.some(
          (value) => value.toLowerCase() === metadata[key]?.toLowerCase()
        )
    )
  );

export const getTranscriptomicFilterOptions = (
  configuration: TranscriptomicConfiguration,
  filters: TranscriptomicFilters
) => {
  const options: TranscriptomicConfiguration['filters'] = {};
  for (const [category, fields] of Object.entries(configuration.filters)) {
    for (const [name, values] of Object.entries(fields)) {
      // Use the other filters to count matches so users can still choose
      // several values in this group.
      const matching = filterTranscriptomicSelections(
        configuration.selections,
        {
          ...filters,
          [name]: []
        }
      );
      const counts = new Map<string, Set<string>>();
      for (const selection of matching) {
        const value = selection.metadata[name]?.toLowerCase();
        if (value === undefined) continue;
        const trackIds = counts.get(value) ?? new Set<string>();
        trackIds.add(selection.track_products[0].track_id);
        counts.set(value, trackIds);
      }
      const selected = new Set(
        filters[name]?.map((value) => value.toLowerCase())
      );
      const distinctValues = new Map<string, string>();
      values.forEach(({ value }) => {
        if (!distinctValues.has(value.toLowerCase()))
          distinctValues.set(value.toLowerCase(), value);
      });
      const available = [...distinctValues.values()]
        .map((value) => ({
          value,
          count: counts.get(value.toLowerCase())?.size ?? 0
        }))
        // Show checked values with zero matches so users can clear them.
        .filter(
          ({ value, count }) => count > 0 || selected.has(value.toLowerCase())
        );
      if (available.length) {
        (options[category] ??= {})[name] = available;
      }
    }
  }
  return options;
};

export const toggleSelectionIds = (
  selectedIds: string[],
  affectedIds: string[],
  checked: boolean
) => {
  const selected = new Set(selectedIds);
  affectedIds.forEach((id) =>
    checked ? selected.add(id) : selected.delete(id)
  );
  return [...selected];
};

export type TranscriptomicSelectionGroup = {
  key: string;
  level: string;
  label: string;
  selections: TranscriptomicSelection[];
  trackIds: string[];
  children: TranscriptomicSelectionGroup[];
};

export const groupTranscriptomicSelectionHierarchy = (
  selections: TranscriptomicSelection[],
  hierarchy: TranscriptomicHierarchyNode[]
): TranscriptomicSelectionGroup[] => {
  const byId = new Map(
    selections.map((selection) => [selection.selection_id, selection])
  );
  const visit = (
    nodes: TranscriptomicHierarchyNode[],
    path: [string, string | null][]
  ): TranscriptomicSelectionGroup[] =>
    nodes.flatMap((node) => {
      const nodePath: typeof path = [...path, [node.level, node.value]];
      const direct = node.selection_ids.flatMap((id) => {
        const selection = byId.get(id);
        return selection ? [selection] : [];
      });
      const children = visit(node.children, nodePath);
      const trackIds = [
        ...new Set([
          ...direct.map((selection) => selection.track_products[0].track_id),
          ...children.flatMap((child) => child.trackIds)
        ])
      ];
      if (!trackIds.length) return [];
      return [
        {
          key: JSON.stringify(nodePath),
          level: node.level,
          label:
            node.display_label ||
            node.value ||
            `Unspecified ${node.level.replaceAll('_', ' ')}`,
          selections: direct,
          trackIds,
          children
        }
      ];
    });
  return visit(hierarchy, []);
};
