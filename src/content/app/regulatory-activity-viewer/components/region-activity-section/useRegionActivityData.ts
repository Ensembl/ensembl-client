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

import { useEffect } from 'react';

import { useAppDispatch } from 'src/store';

import useActivityViewerIds from 'src/content/app/regulatory-activity-viewer/hooks/useActivityViewerIds';
import useEpigenomes from 'src/content/app/regulatory-activity-viewer/hooks/useEpigenomes';
import { useEpigenomesActivityQuery } from 'src/content/app/regulatory-activity-viewer/state/api/activityViewerApiSlice';
import { setLegendItems } from 'src/content/app/regulatory-activity-viewer/state/ui/uiSlice';

/**
 * The purpose of this hook is to combine the preparation of the data
 * needed to render the RegionDetailImage and the EpigenomesActivityImage.
 *
 * Since the prepared data will result in a rendering of thousands (even tens of thousands)
 * of DOM elements, the hook also utilises React's useTransition hook.
 */

const useRegionActivityData = () => {
  const { genomeId, assemblyAccessionId, location } = useActivityViewerIds();
  // const { filteredCombinedEpigenomes, sortedCombinedEpigenomes } =
  //   useEpigenomes();
  const { filteredCombinedEpigenomes } = useEpigenomes();
  const dispatch = useAppDispatch();

  const epigenomeIds = filteredCombinedEpigenomes?.map(
    (epigenome) => epigenome.id
  );

  const {
    isFetching: isEpigenomeActivityDataLoading,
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

  // useEffect(() => {
  //   if (!width || !location || !regionOverviewData || !epigenomeActivityData) {
  //     return;
  //   }

  //   const scale = scaleLinear()
  //     .domain([location.start, location.end])
  //     .rangeRound([0, Math.floor(width)]);

  //   const preparedEpigenomeActivityData = prepareActivityDataForDisplay({
  //     data: epigenomeActivityData,
  //     location,
  //     sortedEpigenomes: sortedCombinedEpigenomes ?? [],
  //     scale
  //   });

  //   startTransition(() => {
  //     setRegionActivityData({
  //       location,
  //       scale,
  //       regionOverviewData,
  //       epigenomeActivityData: preparedEpigenomeActivityData
  //     });
  //   });
  // }, [
  //   width,
  //   location?.start,
  //   location?.end,
  //   regionOverviewData,
  //   epigenomeActivityData,
  //   sortedCombinedEpigenomes
  // ]);

  return {
    data: epigenomeActivityData,
    location,
    isLoading: isEpigenomeActivityDataLoading
  };
};

export default useRegionActivityData;
