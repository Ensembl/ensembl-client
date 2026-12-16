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
  RegionActivityResponse as EpigenomeActivityResponse,
  TrackLegendItem as EpigenomeActivityDataTrackLegendItem
} from '@ensembl/ensembl-regulation/epigenome-activity';

/**
 * RegionActivityResponse contains a track_metadata field, which is an object
 * with key being the name of the data track, and the value being the metadata associated with it.
 * Part of this metadata is legend_items, which have a shape of TrackLegendItem.
 * The type below extends TrackLegendItem by adding to it the name of the data track
 * (i.e. the key of the track_metadata object)
 */
type DataTrackLegendItemWithTrackName = EpigenomeActivityDataTrackLegendItem & {
  track_name: string;
};

export type {
  EpigenomeActivityResponse,
  EpigenomeActivityDataTrackLegendItem,
  DataTrackLegendItemWithTrackName
};
