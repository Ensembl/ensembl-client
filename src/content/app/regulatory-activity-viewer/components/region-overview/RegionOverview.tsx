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

import { useState, useEffect, useCallback, type CSSProperties } from 'react';
import { useLocation, useNavigate } from 'react-router';

import { getGenomicLocationString } from 'src/shared/helpers/genomicLocationHelpers';
import * as urlFor from 'src/shared/helpers/urlHelper';

import { fetchRegionDetails } from 'src/content/app/regulatory-activity-viewer/services/region-data-service/regionDataService';

import {
  getGreedyLocation,
  calculateRequestLocation
} from 'src/content/app/regulatory-activity-viewer/components/region-overview/calculateRequestLocation';

import useActivityViewerIds from 'src/content/app/regulatory-activity-viewer/hooks/useActivityViewerIds';
import useRegionOverviewData, {
  type RegionData,
  type RegionOverviewQuery
} from 'src/content/app/regulatory-activity-viewer/services/region-data-service/useRegionOverviewData';

import RegionOverviewImage from './region-overview-image/RegionOverviewImage';
import RegionOverviewZoomButtons from './region-overview-zoom-buttons/RegionOverviewZoomButtons';

import type { GenePopupMessage } from 'src/content/app/regulatory-activity-viewer/components/activity-viewer-popup/activityViewerPopupMessageTypes';
import type {
  CalculatedTrackPositions,
  ViewportChangeEventPayload
} from '@ensembl/ensembl-regulation/region-overview';

import styles from './RegionOverview.module.css';

const RegionOverview = () => {
  const {
    activeGenomeId,
    assemblyAccessionId,
    location,
    genomeIdForUrl,
    locationForUrl
  } = useActivityViewerIds();
  const [trackPositions, setTrackPositions] =
    useState<CalculatedTrackPositions | null>(null);
  const navigate = useNavigate();
  const urlLocation = useLocation();
  const [routeKey, setRouteKey] = useState(urlLocation.key);

  // viewportOverride stores temporary coordinates while the user is interacting
  // with RegionOverviewImage (e.g. is dragging the image to one or the other side)
  const [viewportOverride, setViewportOverride] =
    useState<ViewportChangeEventPayload | null>(null);
  const [requestedSlice, setRequestedSlice] =
    useState<RegionOverviewQuery | null>(null);

  if (urlLocation.key !== routeKey) {
    setRouteKey(urlLocation.key);
    // update to the url location means that it should be used as source of truth for viewport
    setViewportOverride(null);
  }

  const viewport =
    viewportOverride && location && routeKey === urlLocation.key
      ? { ...location, ...viewportOverride }
      : location;
  if (viewport && assemblyAccessionId) {
    // Recenter the requested slice once half of the original padding is used.
    // Check the requested bounds to avoid refetching on each viewport change while a fetch is pending.
    const viewportLength = viewport.end - viewport.start + 1;
    const padding = Math.floor(viewportLength / 2);
    if (
      requestedSlice?.assemblyId !== assemblyAccessionId ||
      requestedSlice.regionName !== viewport.regionName ||
      Math.max(1, viewport.start - padding) < requestedSlice.start ||
      viewport.end + padding > requestedSlice.end ||
      requestedSlice.end - requestedSlice.start + 1 > viewportLength * 3
    ) {
      setRequestedSlice({
        ...getGreedyLocation(viewport),
        assemblyId: assemblyAccessionId
      });
    }
  }

  const query = viewport && assemblyAccessionId ? requestedSlice : null;
  const { data } = useRegionOverviewData(query);
  const regionLength = data?.region.length;
  useEffect(() => {
    if (query) {
      fetchRegionDetails(
        calculateRequestLocation({
          ...query,
          end: regionLength ? Math.min(query.end, regionLength) : query.end
        })
      );
    }
  }, [query, regionLength]);

  const onViewportChangeEnd = (coordinates: ViewportChangeEventPayload) => {
    if (!location) {
      return;
    }

    if (
      coordinates.start === location.start &&
      coordinates.end === location.end
    ) {
      setViewportOverride(null);
      return;
    }

    setViewportOverride(coordinates);
    const search = new URLSearchParams(urlLocation.search);
    search.set(
      'location',
      getGenomicLocationString({ ...location, ...coordinates })
    );
    navigate(
      {
        pathname: urlLocation.pathname,
        search: decodeURIComponent(search.toString())
      },
      { replace: true }
    );
  };

  const onImageContainerMount = () => {
    // TODO: change to a more appropriate way of changing focus gene id
    document.addEventListener('focus-gene', onFocusGeneChange);

    return () => {
      document.removeEventListener('focus-gene', onFocusGeneChange);
    };
  };

  const onTrackPositionsChange = useCallback(
    (event: CustomEvent<CalculatedTrackPositions>) => {
      setTrackPositions(event.detail);
    },
    []
  );

  const onFocusGeneChange = (event: Event) => {
    if (!genomeIdForUrl || !locationForUrl) {
      // this should never happen; but will keep typescript happy
      return;
    }

    const gene = (event as CustomEvent).detail as GenePopupMessage['content'];

    const newUrl = urlFor.regulatoryActivityViewer({
      genomeId: genomeIdForUrl,
      location: locationForUrl,
      focusGeneId: gene.unversioned_stable_id
    });
    navigate(newUrl);
  };

  if (!activeGenomeId) {
    return null;
  }

  return (
    <div className={styles.grid}>
      <div className={styles.topLeftColumn}>
        {data && <RegionName data={data} />}
      </div>
      <div className={styles.topMiddleColumn}>
        {location && regionLength && (
          <RegionOverviewZoomButtons
            genomeId={activeGenomeId}
            location={location}
            regionLength={regionLength}
          />
        )}
      </div>
      {data && <LeftColumn trackPositions={trackPositions} />}
      <div className={styles.middleColumn} ref={onImageContainerMount}>
        <div className={styles.imageContainer}>
          {viewport && data && (
            <RegionOverviewImage
              key={JSON.stringify([data.assemblyId, data.region.name])}
              data={data}
              location={viewport}
              onTrackPositionsChange={onTrackPositionsChange}
              onViewportChange={setViewportOverride}
              onViewportChangeEnd={onViewportChangeEnd}
            />
          )}
        </div>
      </div>
    </div>
  );
};

const RegionName = (props: { data: RegionData }) => {
  const { data } = props;
  const {
    region: { name: regionName, coordinate_system }
  } = data;

  return (
    <div>
      <span className={styles.light}>{coordinate_system + ' '}</span>
      <span>{regionName}</span>
    </div>
  );
};

const LeftColumn = ({
  trackPositions
}: {
  trackPositions: CalculatedTrackPositions | null;
}) => {
  if (!trackPositions) {
    return null;
  }

  const { genesStrandDivider, regulatoryFeatures } = trackPositions;
  const firstRegulatoryTrackPosition = regulatoryFeatures[0];

  return (
    <div className={styles.leftColumn}>
      <div
        className={styles.trackLabel}
        style={
          {
            '--track-offset-top': `${genesStrandDivider}px`
          } as CSSProperties
        }
      >
        Genes
      </div>
      <div
        className={styles.trackLabel}
        style={
          {
            '--track-offset-top': `${firstRegulatoryTrackPosition}px`
          } as CSSProperties
        }
      >
        Regulatory features
      </div>
    </div>
  );
};

export default RegionOverview;
