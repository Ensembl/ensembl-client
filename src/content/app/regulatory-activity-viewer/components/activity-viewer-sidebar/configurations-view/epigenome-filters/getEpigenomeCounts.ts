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

import {
  getEpigenomeDimensionValues,
  getEpigenomeMetadataValue
} from 'src/content/app/regulatory-activity-viewer/helpers/epigenome-metadata/epigenomeMetadata';
import { filterEpigenomesWithDimensionExcluded } from 'src/content/app/regulatory-activity-viewer/helpers/filter-epigenomes/filterEpigenomes';

import type { Epigenome } from 'src/content/app/regulatory-activity-viewer/types/epigenome';
import type { EpigenomeMetadataDimensions } from 'src/content/app/regulatory-activity-viewer/types/epigenomeMetadataDimensions';
import type { EpigenomeSelectionCriteria } from 'src/content/app/regulatory-activity-viewer/state/epigenome-selection/epigenomeSelectionSelectors';

type Params = {
  activeMetadataDimension: string | null; // user is interacting with metadata items in this dimension
  selectionCriteria: EpigenomeSelectionCriteria;
  epigenomes: Epigenome[];
};

type Counts = {
  [metadataDimension: string]: {
    [metadataName: string]: number;
  };
};

/**
 * - If no filters, return total counts
 * - Apply filters for dimensions, excluding the current dimension
 */

const getEpigenomeCounts = (params: Params) => {
  const { activeMetadataDimension, selectionCriteria } = params;
  const epigenomes = hasAppliedFilters(selectionCriteria)
    ? filterEpigenomesWithDimensionExcluded({
        ...params,
        dimensionToExclude: activeMetadataDimension
      })
    : params.epigenomes;
  const counts: Counts = {};

  if (!epigenomes.length) {
    return counts;
  }

  for (const epigenome of epigenomes) {
    for (const [field, dimensionValue] of Object.entries(epigenome)) {
      if (field === 'id') {
        continue;
      }
      if (!counts[field]) {
        counts[field] = {};
      }
      const values = getEpigenomeDimensionValues(dimensionValue);

      for (const value of values) {
        if (!counts[field][value]) {
          counts[field][value] = 1;
        } else {
          counts[field][value] += 1;
        }
      }
    }
  }

  return counts;
};

const hasAppliedFilters = (selectionCriteria: Params['selectionCriteria']) => {
  for (const filtersSet of Object.values(selectionCriteria)) {
    if (filtersSet.size) {
      return true;
    }
  }
  return false;
};

export const getMetadataItems = (params: {
  dimensionName: keyof EpigenomeMetadataDimensions;
  metadataItems: EpigenomeMetadataDimensions[keyof EpigenomeMetadataDimensions];
  selectionCriteria: EpigenomeSelectionCriteria;
  epigenomes: Epigenome[];
}) => {
  const { dimensionName, selectionCriteria } = params;
  const counts: Record<string, number> = {};

  // Filter out epigenomes applying to them filters from the dimension other than the current one
  const filteredEpigenomes = filterEpigenomesWithDimensionExcluded({
    selectionCriteria,
    epigenomes: params.epigenomes,
    dimensionToExclude: dimensionName
  });

  for (const epigenome of filteredEpigenomes) {
    for (const item of getEpigenomeDimensionValues(epigenome[dimensionName])) {
      const count = counts[item];
      if (!count) {
        counts[item] = 1;
      } else {
        counts[item] += 1;
      }
    }
  }

  const metadataItems = params.metadataItems.values.filter((item) => {
    const value = getEpigenomeMetadataValue(item);
    return counts[value] || selectionCriteria[dimensionName]?.has(value);
  });

  return {
    metadataItems: {
      ...params.metadataItems,
      values: metadataItems
    } as EpigenomeMetadataDimensions[keyof EpigenomeMetadataDimensions],
    counts
  };
};

export default getEpigenomeCounts;
