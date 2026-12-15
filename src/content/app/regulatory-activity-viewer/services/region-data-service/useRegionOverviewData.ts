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

import { useState, useEffect } from 'react';
import { map, filter, distinctUntilChanged } from 'rxjs';

import { regionDetailsState$ } from 'src/content/app/regulatory-activity-viewer/services/region-data-service/regionDataService';

import {
  createBins,
  createBinKey
} from 'src/content/app/regulatory-activity-viewer/services/region-data-service/binsHelper';

import type { GenomicLocation } from 'src/shared/helpers/genomicLocationHelpers';
import type {
  OverviewRegion,
  GeneInRegionOverview,
  RegulatoryFeature
} from 'src/content/app/regulatory-activity-viewer/types/regionOverview';

export type RegionData = {
  assemblyId: string;
  region: OverviewRegion['region'];
  genes: OverviewRegion['genes'];
  regulatory_features: OverviewRegion['regulatory_features'];
};

const isInQueriedSlice = (
  feature: { start: number; end: number },
  query: { start: number; end: number }
) => {
  return feature.end >= query.start && feature.start <= query.end;
};

export type RegionOverviewQuery = GenomicLocation & { assemblyId: string };

const createDataObservable = (query: RegionOverviewQuery) => {
  return regionDetailsState$.pipe(
    map((state) => state.data),
    distinctUntilChanged(),
    map((data) => {
      if (
        query.assemblyId !== data?.assemblyId ||
        query.regionName !== data.region.name
      ) {
        return null;
      }
      const location = {
        regionName: query.regionName,
        start: Math.max(query.start, 1),
        end: Math.min(query.end, data.region.length)
      };
      const bins = createBins(location);
      return bins.every((bin) => !!data.bins[createBinKey(bin)])
        ? { regionData: data, location, bins }
        : null;
    }),
    filter((slice) => slice !== null),
    map(({ regionData, location, bins }) => {
      const genes: GeneInRegionOverview[] = [];
      const regulatoryFeatures: RegulatoryFeature[] = [];

      for (const [index, coordinates] of bins.entries()) {
        const bin = regionData.bins[createBinKey(coordinates)];
        const prevBinEnd = bins[index - 1]?.end;

        for (const gene of bin.genes) {
          if (!isInQueriedSlice(gene, location)) {
            continue;
          } else if (prevBinEnd && gene.start <= prevBinEnd) {
            continue;
          } else {
            genes.push(gene);
          }
        }

        for (const regFeature of bin.regulatory_features) {
          if (!isInQueriedSlice(regFeature, location)) {
            continue;
          } else if (prevBinEnd && regFeature.start <= prevBinEnd) {
            continue;
          } else {
            regulatoryFeatures.push(regFeature);
          }
        }
      }

      const data: RegionData = {
        assemblyId: regionData.assemblyId,
        region: regionData.region,
        genes: {
          data: genes
        },
        regulatory_features: {
          feature_types: regionData.regulatory_feature_types,
          data: regulatoryFeatures
        }
      };

      return { data, location };
    })
  );
};

const useRegionOverviewData = (params: RegionOverviewQuery | null) => {
  const [slice, setSlice] = useState<{
    data: RegionData;
    location: GenomicLocation;
  } | null>(null);

  const assemblyId = params?.assemblyId;
  const regionName = params?.regionName;
  const start = params?.start;
  const end = params?.end;

  useEffect(() => {
    if (!assemblyId || !regionName || !start || !end) {
      return;
    }

    const data$ = createDataObservable({
      assemblyId,
      regionName,
      start,
      end
    });
    const subscription = data$.subscribe(setSlice);

    return () => {
      subscription.unsubscribe();
    };
  }, [assemblyId, regionName, start, end]);

  // Keep the previous window available during a pan while the next one loads.
  const matchingSlice =
    slice?.data.assemblyId === assemblyId &&
    slice?.location.regionName === regionName
      ? slice
      : null;

  return {
    data: matchingSlice?.data ?? null,
    loadedLocation: matchingSlice?.location ?? null
  };
};

export default useRegionOverviewData;
