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

import { memo, type DetailedHTMLProps, type HTMLAttributes } from 'react';
import '@ensembl/ensembl-regulation/region-overview';

import type {
  RegionOverview as RegionOverviewElement,
  InputData as RegionOverviewElementInputData,
  Colors as RegionOverviewElementColors,
  CalculatedTrackPositions,
  FeatureClickPayload
} from '@ensembl/ensembl-regulation/region-overview';

// FIXME: remove?
import type { RegionData } from 'src/content/app/regulatory-activity-viewer/services/region-data-service/useRegionOverviewData';
import type { GenomicLocation } from 'src/shared/helpers/genomicLocationHelpers';

// import styles from './RegionOverviewImage.module.css';

type Props = {
  activeGenomeId: string;
  data: RegionData;
  location: GenomicLocation;
  focusGeneId?: string | null; // TODO: this will need to evolve, because focused feature does not have to be gene; also, focus object will probably come from redux
  onTrackPositionsChange: (
    event: CustomEvent<CalculatedTrackPositions>
  ) => void;
};

const RegionOverviewImage = (props: Props) => {
  const {
    // activeGenomeId,
    data,
    location,
    // focusGeneId,
    onTrackPositionsChange
  } = props;

  const { regionName, start, end } = location;

  // TODO: show popup when a feature is clicked
  const onFeatureClick = (event: CustomEvent<FeatureClickPayload>) => {
    // eslint-disable-next-line
    console.log('click', event.detail);
  };

  // FIXME:
  // - should fetch region length (use the region length fetched from request to region annotation endpoint)
  // - should memoise data?
  return (
    <ens-reg-region-annotation
      regionaName={regionName}
      start={start}
      end={end}
      regionLength={Infinity}
      data={{
        genes: data.genes.data,
        regulatory_features: data.regulatory_features.data,
        regulatory_feature_types: data.regulatory_features.feature_types
      }}
      onens-reg-track-positions={onTrackPositionsChange}
      onens-reg-feature-click={onFeatureClick}
    />
  );
};

type RegulatoryRegionAnnotationElementProps = DetailedHTMLProps<
  HTMLAttributes<RegionOverviewElement>,
  RegionOverviewElement
> & {
  regionaName: string;
  start: number;
  end: number;
  regionLength: number;
  data: RegionOverviewElementInputData;
  colors?: Partial<RegionOverviewElementColors>;
  focusGeneId?: string | null;
  focusRegulatoryFeatureIds?: string[];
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
