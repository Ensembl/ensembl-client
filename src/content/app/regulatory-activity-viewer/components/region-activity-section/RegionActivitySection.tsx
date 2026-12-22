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

import { memo } from 'react';
import classNames from 'classnames';

import { MAX_SLICE_LENGTH_FOR_DETAILED_VIEW } from 'src/content/app/regulatory-activity-viewer/constants/activityViewerConstants';

import useRegionActivityData from './useRegionActivityData';
import useActivityViewerIds from 'src/content/app/regulatory-activity-viewer/hooks/useActivityViewerIds';

import { RegionActivitySectionContextProvider } from './RegionActivityTracksContext';
import EpigenomesActivityImageContainer from 'src/content/app/regulatory-activity-viewer/components/epigenomes-activity/EpigenomesActivityImageContainer';
import GeneExpressionLevels from 'src/content/app/regulatory-activity-viewer/components/gene-expression-levels/GeneExpressionLevels';
import EpigenomeLabels from 'src/content/app/regulatory-activity-viewer/components/selected-epigenomes/epigenomes-sorter/EpigenomeLabels';
import ActivityViewerMiddleColumnLoader from 'src/content/app/regulatory-activity-viewer/components/activity-viewer-middle-column-loader/ActivityViewerMiddleColumnLoader';

import styles from './RegionActivitySection.module.css';

const RegionActivitySectionWrapper = () => {
  const { location, assemblyAccessionId } = useActivityViewerIds();

  if (!location) {
    return null;
  }

  const sliceSize = location.end - location.start + 1;

  if (sliceSize > MAX_SLICE_LENGTH_FOR_DETAILED_VIEW) {
    const componentClasses = classNames(styles.section, styles.grid);
    return (
      <div className={componentClasses}>
        <div className={styles.middleColumn}>
          Please zoom in to view the details
        </div>
      </div>
    );
  }

  return (
    <RegionActivitySectionContextProvider key={assemblyAccessionId}>
      <RegionActivitySection />
    </RegionActivitySectionContextProvider>
  );
};

const RegionActivitySection = () => {
  const { view, isPending, isError } = useRegionActivityData();

  const componentClasses = classNames(styles.section, styles.grid);

  return (
    <div className={componentClasses}>
      <div className={classNames(styles.leftColumn)}>
        {view?.metadata && (
          <EpigenomeLabels
            epigenomes={view.epigenomes}
            sortingDimensions={view.sortingDimensions}
            displayDimensions={view.metadata.ui_spec.table_layout}
            allDimensions={view.metadata.dimensions}
          />
        )}
      </div>
      <div className={styles.middleColumn}>
        {view && (
          <EpigenomesActivityImageContainer
            data={view.data}
            start={view.location.start}
            end={view.location.end}
            isPending={isPending}
          />
        )}
        {!view &&
          (isError ? (
            <p>Unable to load epigenome activity.</p>
          ) : (
            <ActivityViewerMiddleColumnLoader />
          ))}
      </div>
      <div className={classNames(styles.rightColumn)}>
        {view && <GeneExpressionLevels />}
      </div>
    </div>
  );
};

export default memo(RegionActivitySectionWrapper);
