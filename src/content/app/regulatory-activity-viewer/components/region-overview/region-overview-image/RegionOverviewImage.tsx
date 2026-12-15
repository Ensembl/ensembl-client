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
  memo,
  useMemo,
  type DetailedHTMLProps,
  type HTMLAttributes
} from 'react';
import '@ensembl/ensembl-regulation/region-overview';

import type {
  RegionOverview as RegionOverviewElement,
  InputData as RegionOverviewElementInputData,
  Colors as RegionOverviewElementColors,
  CalculatedTrackPositions,
  FeatureClickPayload,
  ViewportChangeEventPayload
} from '@ensembl/ensembl-regulation/region-overview';

import type { RegionData } from 'src/content/app/regulatory-activity-viewer/services/region-data-service/useRegionOverviewData';
import type { GenomicLocation } from 'src/shared/helpers/genomicLocationHelpers';

type Props = {
  data: RegionData;
  location: GenomicLocation;
  onTrackPositionsChange: (
    event: CustomEvent<CalculatedTrackPositions>
  ) => void;
  onViewportChange: (viewport: ViewportChangeEventPayload) => void;
  onViewportChangeEnd: (viewport: ViewportChangeEventPayload) => void;
};

const RegionOverviewImage = (props: Props) => {
  const { data, location, onTrackPositionsChange } = props;
  const { regionName, start, end } = location;
  const imageData = useMemo(
    () => ({
      genes: data.genes.data,
      regulatory_features: data.regulatory_features.data,
      regulatory_feature_types: data.regulatory_features.feature_types
    }),
    [data]
  );

  // TODO: show popup when a feature is clicked
  const onFeatureClick = (event: CustomEvent<FeatureClickPayload>) => {
    // eslint-disable-next-line
    console.log('click', event.detail);
  };

  return (
    <ens-reg-region-annotation
      regionName={regionName}
      start={start}
      end={end}
      regionLength={data.region.length}
      data={imageData}
      onens-reg-track-positions={onTrackPositionsChange}
      onens-reg-feature-click={onFeatureClick}
      onviewport-change={(event) => props.onViewportChange(event.detail)}
      onviewport-change-end={(event) => props.onViewportChangeEnd(event.detail)}
    />
  );
};

type RegulatoryRegionAnnotationElementProps = DetailedHTMLProps<
  HTMLAttributes<RegionOverviewElement>,
  RegionOverviewElement
> & {
  regionName: string;
  start: number;
  end: number;
  regionLength: number;
  data: RegionOverviewElementInputData;
  colors?: Partial<RegionOverviewElementColors>;
  focusGeneId?: string | null;
  focusRegulatoryFeatureIds?: string[];
  'onviewport-change'?: (
    event: CustomEvent<ViewportChangeEventPayload>
  ) => void;
  'onviewport-change-end'?: (
    event: CustomEvent<ViewportChangeEventPayload>
  ) => void;
};

declare module 'react/jsx-runtime' {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace JSX {
    interface IntrinsicElements {
      'ens-reg-region-annotation': RegulatoryRegionAnnotationElementProps;
    }
  }
}

export default memo(RegionOverviewImage);
