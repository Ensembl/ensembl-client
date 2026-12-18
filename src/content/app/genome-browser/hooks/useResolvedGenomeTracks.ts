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

import { useMemo } from 'react';
import { useAppSelector } from 'src/store';
import {
  useGenomeTracksQuery,
  useTrackCategoryConfigurationQuery
} from 'src/content/app/genome-browser/state/api/genomeBrowserApiSlice';
import { resolveTranscriptomicTracks } from 'src/content/app/genome-browser/helpers/transcriptomic';
import { TrackType } from 'src/content/app/genome-browser/state/track-settings/trackSettingsConstants';

// Add the tracks selected in the transcriptomic drawer to the Track API track
// list. The cached transcriptomic configuration supplies their names and details.
export default function useResolvedGenomeTracks(
  genomeId: string,
  { loadConfiguration = false } = {}
) {
  const categoryId = 'transcriptomic';
  const { currentData: categories } = useGenomeTracksQuery(genomeId, {
    skip: !genomeId
  });
  const hasTranscriptomic = !!categories?.some(
    (category) => category.track_category_id === categoryId
  );
  const trackSettings = useAppSelector(
    (state) =>
      state.browser.trackSettings[genomeId]?.settingsForIndividualTracks
  );
  const trackIds = useMemo(
    () =>
      Object.values(trackSettings ?? {})
        .filter(
          (track) =>
            track.trackType === TrackType.REGULAR &&
            track.configuredCategoryId === categoryId
        )
        .map(({ id }) => id),
    [trackSettings]
  );
  const configurationQuery = useTrackCategoryConfigurationQuery(
    { genomeId, categoryId },
    { skip: !hasTranscriptomic || (!loadConfiguration && !trackIds.length) }
  );
  const configuration = configurationQuery.currentData;

  const currentData = useMemo(() => {
    if (!categories || !hasTranscriptomic) {
      return categories;
    }
    if (!trackSettings) {
      return undefined;
    }
    if (!configuration || !trackIds.length) {
      return categories;
    }
    return categories.map((category) =>
      category.track_category_id === categoryId
        ? {
            ...category,
            track_list: resolveTranscriptomicTracks(
              configuration.selections,
              trackIds
            )
          }
        : category
    );
  }, [categories, hasTranscriptomic, trackSettings, configuration, trackIds]);

  return { currentData, categories, configurationQuery };
}
