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
import '@ensembl/ensembl-regulation/epigenome-activity';

import useRegionActivityTracksContext from 'src/content/app/regulatory-activity-viewer/components/region-activity-section/useRegionActivityTracksContext';

import type {
  EpigenomeActivity as EpigenomeActivityElement,
  TrackData as EpigenomeActivityElementTrackData,
  TrackMetadata as EpigenomeActivityElementTrackMetadata,
  TrackVisibility as EpigenomeActivityElementDataTrackVisibility,
  SelectedLocation as EpigenomeActivityElementSelectedLocation,
  Colors as EpigenomeActivityElementColors,
  TrackPositionsPayload as EpigenomeActivityTrackPositionsPayload
} from '@ensembl/ensembl-regulation/epigenome-activity';

import type { EpigenomeActivityResponse } from 'src/content/app/regulatory-activity-viewer/types/epigenomeActivity';

export type Props = {
  data: EpigenomeActivityResponse;
  start: number;
  end: number;
};

const EpigenomeActivityImage = ({ data, start, end }: Props) => {
  const { setTrackPositions } = useRegionActivityTracksContext();
  // const imageHeight = getImageHeight(props.data);

  const onTrackPositionsChange = (
    event: CustomEvent<EpigenomeActivityTrackPositionsPayload>
  ) => {
    setTrackPositions(event.detail);
  };

  return (
    <ens-reg-epigenome-activity
      tracks={data.groups}
      trackMetadata={data.track_metadata}
      start={start}
      end={end}
      ontrack-positions-change={onTrackPositionsChange}
    />
  );
};

type EpigenomeActivityElementProps = DetailedHTMLProps<
  HTMLAttributes<EpigenomeActivityElement>,
  EpigenomeActivityElement
> & {
  start: number;
  end: number;
  tracks: EpigenomeActivityElementTrackData[];
  trackMetadata?: EpigenomeActivityElementTrackMetadata;
  dataTrackVisibility?: EpigenomeActivityElementDataTrackVisibility;
  minimumRowHeight?: number;
  selectedLocations?: EpigenomeActivityElementSelectedLocation[];
  colors?: Partial<EpigenomeActivityElementColors>;
};

declare module 'react/jsx-runtime' {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace JSX {
    interface IntrinsicElements {
      'ens-reg-epigenome-activity': EpigenomeActivityElementProps;
    }
  }
}

export default memo(EpigenomeActivityImage);
