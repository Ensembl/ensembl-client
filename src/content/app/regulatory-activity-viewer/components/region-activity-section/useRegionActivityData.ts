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

import { useEffect, useMemo, useState } from 'react';

import { useAppDispatch } from 'src/store';

import useActivityViewerIds from 'src/content/app/regulatory-activity-viewer/hooks/useActivityViewerIds';
import useEpigenomes from 'src/content/app/regulatory-activity-viewer/hooks/useEpigenomes';
import { useEpigenomesActivityQuery } from 'src/content/app/regulatory-activity-viewer/state/api/activityViewerApiSlice';
import { setLegendItems } from 'src/content/app/regulatory-activity-viewer/state/ui/uiSlice';

const useRegionActivityData = () => {
  const { genomeId, assemblyAccessionId, location } = useActivityViewerIds();
  const {
    isLoading: areEpigenomesLoading,
    isError: isEpigenomesError,
    filteredCombinedEpigenomes,
    sortedCombinedEpigenomes,
    epigenomeSortingDimensions,
    epigenomeMetadataDimensionsResponse
  } = useEpigenomes();
  const dispatch = useAppDispatch();

  const epigenomeIds = filteredCombinedEpigenomes?.map(
    (epigenome) => epigenome.id
  );

  const {
    isFetching: isEpigenomeActivityDataLoading,
    isError: isEpigenomeActivityDataError,
    currentData: epigenomeActivityData
  } = useEpigenomesActivityQuery(
    {
      assemblyId: assemblyAccessionId ?? '',
      epigenomeIds: epigenomeIds ?? [],
      regionName: location?.regionName ?? '',
      locations: location ? [{ start: location.start, end: location.end }] : []
    },
    {
      skip: !assemblyAccessionId || !epigenomeIds || !location
    }
  );

  useEffect(() => {
    // As a side effect of loading epigenome activity data,
    // save the histones metadata to the redux store.
    // This will be used elsewhere to build a legend
    // for the elements of epigenome activity tracks.
    if (!genomeId || !epigenomeActivityData) {
      return;
    }

    const legendItems = Object.entries(epigenomeActivityData.track_metadata)
      .flatMap(([key, metadata]) =>
        metadata.legend_items.map((item) => ({ ...item, track_name: key }))
      )
      .toSorted((item1, item2) => item1.legend_index - item2.legend_index);

    dispatch(setLegendItems({ genomeId, legendItems }));
  }, [dispatch, genomeId, epigenomeActivityData]);

  const currentView = useMemo(() => {
    if (!epigenomeActivityData || !sortedCombinedEpigenomes || !location) {
      return undefined;
    }

    const groupsById = new Map(
      epigenomeActivityData.groups.map((group) => [
        group.epigenome_ids.join(', '),
        group
      ])
    );

    const groups = sortedCombinedEpigenomes.map(
      ({ id }) =>
        // Keep a row for each label, even when its activity group is missing.
        groupsById.get(id) ?? {
          epigenome_ids: id.split(', '),
          tracks: []
        }
    );

    return {
      data: { ...epigenomeActivityData, groups },
      location,
      epigenomes: sortedCombinedEpigenomes,
      sortingDimensions: epigenomeSortingDimensions ?? [],
      metadata: epigenomeMetadataDimensionsResponse
    };
  }, [
    epigenomeActivityData,
    sortedCombinedEpigenomes,
    location,
    epigenomeSortingDimensions,
    epigenomeMetadataDimensionsResponse
  ]);

  const [lastView, setLastView] = useState(currentView);
  if (currentView && currentView !== lastView) {
    setLastView(currentView);
  }

  const isPending = isEpigenomeActivityDataLoading || areEpigenomesLoading;
  return {
    view: currentView ?? (isPending ? lastView : undefined),
    isPending,
    isError: isEpigenomeActivityDataError || isEpigenomesError
  };
};

export default useRegionActivityData;
