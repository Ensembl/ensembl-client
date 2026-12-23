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

import type { GenomicTrack } from './tracks';

export type TrackSelection = {
  selection_id: string;
  display_label: string;
  display_detail?: string;
  selection_level: string;
  run_count?: number;
  run_accessions?: string[];
  data_type: string;
  metadata: Record<string, string | null>;
  track_products: [TrackSelectionProduct];
};

export type TrackSelectionProduct = {
  track_type: string;
  track_id: string;
  description: string;
  sources: GenomicTrack['sources'];
};

export type TrackCategoryConfiguration = {
  genome_id: string;
  track_count: number;
  selections: TrackSelection[];
  selection_hierarchy: TrackSelectionHierarchyNode[];
  filters: Record<string, Record<string, { value: string; count: number }[]>>;
};

export type TrackSelectionHierarchyNode = {
  level: string;
  selectable?: boolean;
  value: string | null;
  display_label: string | null;
  // IDs of the entries in the configuration's selections array for this group.
  selection_ids: string[];
  children: TrackSelectionHierarchyNode[];
};

export type TrackSelectionFilters = Record<string, string[]>;
