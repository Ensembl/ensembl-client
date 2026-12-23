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

import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router';

import * as urlFor from 'src/shared/helpers/urlHelper';
import useActivityViewerIds from 'src/content/app/regulatory-activity-viewer/hooks/useActivityViewerIds';
import {
  regionDetailsState$,
  type RegionDetailsData
} from 'src/content/app/regulatory-activity-viewer/services/region-data-service/regionDataService';

import LocationSearch from 'src/shared/components/location-search/LocationSearch';
import ActivityViewerFocusFeatureInfo from 'src/content/app/regulatory-activity-viewer/components/activity-viewer-focus-feature-info/ActivityViewerFocusFeatureInfo';
import RegionOverviewNavButtons from './RegionOverviewNavButtons';

import styles from './ActivityViewerTopBar.module.css';

const ActivityViewerTopBar = () => {
  const { genomeId, genomeIdForUrl, assemblyAccessionId, location } =
    useActivityViewerIds();
  const navigate = useNavigate();
  const [regionDetails, setRegionDetails] = useState<RegionDetailsData | null>(
    null
  );

  useEffect(() => {
    const subscription = regionDetailsState$.subscribe(({ data }) =>
      setRegionDetails(data)
    );
    return () => subscription.unsubscribe();
  }, []);

  const region =
    regionDetails?.assemblyId === assemblyAccessionId &&
    regionDetails.region.name === location?.regionName
      ? regionDetails.region
      : null;

  const onLocationChange = (nextLocation: string) => {
    navigate(
      urlFor.regulatoryActivityViewer({
        genomeId: genomeIdForUrl,
        location: nextLocation
      })
    );
  };

  return (
    <div className={styles.grid}>
      <div className={styles.title}>Regulation</div>
      <div className={styles.region}>
        {region && (
          <span className={styles.regionName}>
            <span className={styles.coordinateSystem}>
              {region.coordinate_system}
            </span>{' '}
            {region.name}
          </span>
        )}
        <ActivityViewerFocusFeatureInfo />
      </div>
      {location && (
        <div className={styles.navigation}>
          {region && (
            <RegionOverviewNavButtons
              location={location}
              regionLength={region.length}
            />
          )}
          {genomeId && genomeIdForUrl && (
            <LocationSearch
              key={genomeId}
              genomeId={genomeId}
              location={location}
              variety="compact"
              onChange={onLocationChange}
            />
          )}
        </div>
      )}
    </div>
  );
};

export default ActivityViewerTopBar;
