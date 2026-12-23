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
  CollapsibleSection,
  CollapsibleSectionHead,
  CollapsibleSectionBody
} from 'src/shared/components/collapsible-section/CollapsibleSection';
import type { GenomicTrack } from 'src/content/app/genome-browser/state/types/tracks';
import TrackPanelRegularItem from './TrackPanelRegularItem';
import styles from './TrackPanelCategoryTracks.module.css';

export default function TrackPanelCategoryTracks({
  genomeId,
  tracks
}: {
  genomeId: string;
  tracks: GenomicTrack[];
}) {
  const groups = new Map<string | undefined, GenomicTrack[]>();
  for (const track of tracks) {
    const id = track.group?.id;
    const group = groups.get(id);
    if (group) {
      group.push(track);
    } else {
      groups.set(id, [track]);
    }
  }

  return [...groups].map(([id, tracks]) => {
    const label = tracks[0].group?.label;
    const rows = (
      <dl key={id ?? 'tracks'}>
        {tracks.map((track) => (
          <TrackPanelRegularItem
            {...track}
            genomeId={genomeId}
            key={track.track_id}
          />
        ))}
      </dl>
    );
    return label ? (
      <section key={id} aria-label={`${label} tracks`}>
        <CollapsibleSection>
          <CollapsibleSectionHead className={styles.groupHeading}>
            {label}
          </CollapsibleSectionHead>
          <CollapsibleSectionBody className={styles.groupTracks}>
            {rows}
          </CollapsibleSectionBody>
        </CollapsibleSection>
      </section>
    ) : (
      rows
    );
  });
}
