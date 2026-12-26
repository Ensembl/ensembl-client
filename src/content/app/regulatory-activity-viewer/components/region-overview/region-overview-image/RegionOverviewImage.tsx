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
  useCallback,
  useMemo,
  useRef,
  useState,
  type DetailedHTMLProps,
  type HTMLAttributes
} from 'react';
import '@ensembl/ensembl-regulation/region-overview';

import ActivityViewerPopup from 'src/content/app/regulatory-activity-viewer/components/activity-viewer-popup/ActivityViewerPopup';

import type {
  RegionOverview as RegionOverviewElement,
  InputData as RegionOverviewElementInputData,
  Colors as RegionOverviewElementColors,
  CalculatedTrackPositions,
  FeatureClickPayload,
  ViewportChangeEventPayload
} from '@ensembl/ensembl-regulation/region-overview';

import type { RegionData } from 'src/content/app/regulatory-activity-viewer/services/region-data-service/useRegionOverviewData';
import type { PopupMessage } from 'src/content/app/regulatory-activity-viewer/components/activity-viewer-popup/activityViewerPopupMessageTypes';
import type { GenomicLocation } from 'src/shared/helpers/genomicLocationHelpers';

import styles from './RegionOverviewImage.module.css';

type Props = {
  data: RegionData;
  location: GenomicLocation;
  focusGeneId?: string | null;
  onFocusGene: (geneId: string) => void;
  onTrackPositionsChange: (
    event: CustomEvent<CalculatedTrackPositions>
  ) => void;
  onViewportChange: (viewport: ViewportChangeEventPayload) => void;
  onViewportChangeEnd: (viewport: ViewportChangeEventPayload) => void;
};

const RegionOverviewImage = (props: Props) => {
  const { data, location, onTrackPositionsChange } = props;
  const { regionName, start, end } = location;
  const containerRef = useRef<HTMLDivElement>(null);
  const [popup, setPopup] = useState<{
    clickTime: number;
    message: PopupMessage;
    location: GenomicLocation;
  } | null>(null);
  const closePopup = useCallback(() => setPopup(null), []);

  if (popup && (popup.location.start !== start || popup.location.end !== end)) {
    setPopup(null);
  }

  const imageData = useMemo(
    () => ({
      genes: data.genes.data,
      regulatory_features: data.regulatory_features.data,
      regulatory_feature_types: data.regulatory_features.feature_types
    }),
    [data]
  );

  const onFeatureClick = (event: CustomEvent<FeatureClickPayload>) => {
    const container = containerRef.current;
    if (!container) {
      return;
    }

    const { left: containerLeft, top: containerTop } =
      container.getBoundingClientRect();
    const { x, y, featureType, data } = event.detail;
    const coordinates = { x: x - containerLeft, y: y - containerTop };
    let message: PopupMessage;

    if (featureType === 'gene') {
      const { stableId, unversionedStableId, regionName, ...gene } = data;
      message = {
        coordinates,
        type: featureType,
        content: {
          ...gene,
          stable_id: stableId,
          unversioned_stable_id: unversionedStableId,
          region_name: regionName
        }
      };
    } else {
      const { regionName, ...feature } = data;
      message = {
        coordinates,
        type: featureType,
        content: { ...feature, region_name: regionName }
      };
    }

    // PointerBox measures its anchor and content when it mounts.
    setPopup({ clickTime: event.timeStamp, location, message });
  };

  const focusGeneId = props.focusGeneId
    ? (data.genes.data.find(
        (gene) => gene.unversioned_stable_id === props.focusGeneId
      )?.stable_id ?? props.focusGeneId)
    : null;

  return (
    <div ref={containerRef} className={styles.popupContainer}>
      <ens-reg-region-annotation
        regionName={regionName}
        start={start}
        end={end}
        regionLength={data.region.length}
        data={imageData}
        focusGeneId={focusGeneId}
        onens-reg-track-positions={onTrackPositionsChange}
        onens-reg-feature-click={onFeatureClick}
        onviewport-change={(event) => props.onViewportChange(event.detail)}
        onviewport-change-end={(event) =>
          props.onViewportChangeEnd(event.detail)
        }
      />
      {popup && (
        <ActivityViewerPopup
          key={popup.clickTime}
          message={popup.message}
          onClose={closePopup}
          onFocusGene={props.onFocusGene}
        />
      )}
    </div>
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
  'onens-reg-feature-click'?: (event: CustomEvent<FeatureClickPayload>) => void;
  'onens-reg-track-positions'?: (
    event: CustomEvent<CalculatedTrackPositions>
  ) => void;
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
