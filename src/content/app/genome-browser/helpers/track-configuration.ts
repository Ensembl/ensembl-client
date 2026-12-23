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
  TrackSelection,
  TrackCategoryConfiguration,
  TrackSelectionFilters,
  TrackSelectionHierarchyNode
} from 'src/content/app/genome-browser/state/types/track-configuration';

export const filterTrackSelections = (
  selections: TrackSelection[],
  filters: TrackSelectionFilters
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

export const getTrackFilterOptions = (
  configuration: TrackCategoryConfiguration,
  filters: TrackSelectionFilters
) => {
  const options: TrackCategoryConfiguration['filters'] = {};
  for (const [category, fields] of Object.entries(configuration.filters)) {
    for (const [name, values] of Object.entries(fields)) {
      // Use the other filters to count matches so users can still choose
      // several values in this group.
      const matching = filterTrackSelections(configuration.selections, {
        ...filters,
        [name]: []
      });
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

export type TrackSelectionGroup = {
  key: string;
  selectable: boolean;
  label: string;
  selections: TrackSelection[];
  trackIds: string[];
  children: TrackSelectionGroup[];
};

export const groupTrackSelectionHierarchy = (
  selections: TrackSelection[],
  hierarchy: TrackSelectionHierarchyNode[]
): TrackSelectionGroup[] => {
  const byId = new Map(
    selections.map((selection) => [selection.selection_id, selection])
  );
  const visit = (
    nodes: TrackSelectionHierarchyNode[],
    path: [string, string | null][]
  ): TrackSelectionGroup[] =>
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
          selectable: node.selectable ?? true,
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
