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

import type { ReactNode } from 'react';

import { useAppSelector } from 'src/store';

import { getLegendItems } from 'src/content/app/regulatory-activity-viewer/state/ui/uiSelectors';

import { Legend, LegendItem, LegendMarker } from 'src/shared/components/legend';

import type { DataTrackLegendItemWithTrackName as DataTrackLegendItemType } from 'src/content/app/regulatory-activity-viewer/types/epigenomeActivity';

import styles from './ActivityTracksLegend.module.css';

type Props = {
  genomeId: string;
};

const ActivityTracksLegend = ({ genomeId }: Props) => {
  const legendItems = useAppSelector((state) =>
    getLegendItems(state, genomeId)
  );

  return (
    <Legend>
      {legendItems.map((item) => (
        <DataTrackLegendItem key={item.label} {...item} />
      ))}
    </Legend>
  );
};

const DataTrackLegendItem = (props: DataTrackLegendItemType) => {
  let marker: ReactNode;

  if (props.track_name === 'open_chromatin') {
    if (props.data_type === 'signal') {
      marker = <OpenChromatinPeakMarker />;
    } else {
      marker = <OpenChromatinSignalMarker />;
    }
  } else {
    marker = (
      <LegendMarker
        className={styles.defaultMarker}
        style={{ backgroundColor: props.fill_color }}
      />
    );
  }

  return (
    <LegendItem className={styles.histone}>
      {marker}
      <span>{props.label}</span>
    </LegendItem>
  );
};

const OpenChromatinPeakMarker = () => {
  return <LegendMarker className={styles.openChromatinPeak} />;
};

const OpenChromatinSignalMarker = () => {
  return <LegendMarker className={styles.openChromatinSignal} />;
};

export default ActivityTracksLegend;
