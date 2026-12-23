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

import { TrackSet } from 'src/content/app/genome-browser/components/track-panel/trackPanelConfig';

type GenomicTrackType = 'gene' | 'variant' | 'regular';

export type GenomicTrack = {
  track_id: string;
  type: GenomicTrackType;
  label: string;
  additional_info: string;
  description: string;
  on_by_default: boolean;
  display_order: number;
  group?: { id: string; label: string };
  sources: Array<{
    name: string;
    url: string | null;
    details?: string;
  }>;
};

export type GenomeTrackCategory = {
  label: string;
  track_category_id: string;
  track_list: GenomicTrack[];
  type: TrackSet;
  configuration_url?: string;
};
