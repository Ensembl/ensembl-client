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

import { useCallback } from 'react';
import { useSearchParams } from 'react-router';

import { useAppSelector, useAppDispatch } from 'src/store';

import * as urlFor from 'src/shared/helpers/urlHelper';
import { buildFocusIdForUrl } from 'src/shared/helpers/focusObjectHelpers';

import { getTranscriptSequenceViewFromSearchParams } from 'src/content/app/sequence-viewer/utils/getTranscriptSequenceView';

import useSequenceViewerIds from 'src/content/app/sequence-viewer/hooks/useSequenceViewerIds';

import { getSequenceSettings } from 'src/content/app/sequence-viewer/state/settings/settingsSelectors';
import {
  updateSequenceSettings,
  type SequenceSettings
} from 'src/content/app/sequence-viewer/state/settings/settingsSlice';
import {
  useTranscriptInfoQuery,
  useTranscriptSidebarPanelsQuery
} from 'src/content/app/sequence-viewer/state/api/sequenceViewerApiSlice';

import { SidebarLoader } from 'src/shared/components/loader';
import SequenceSidebarPanels from './SequenceSidebarPanels';
import SidebarSectionHeading from 'src/shared/components/sidebar-section-heading/SidebarSectionHeading';
import GeneName from 'src/shared/components/gene-name/GeneName';
import ViewInApp from 'src/shared/components/view-in-app/ViewInApp';

import styles from './SequenceViewerSidebar.module.css';

const TranscriptSequenceSidebar = () => {
  const { genomeId, genomeIdForUrl, parsedFocusObjectId } =
    useSequenceViewerIds();
  const transcriptId = parsedFocusObjectId?.objectId;
  const [searchParams] = useSearchParams();
  const dispatch = useAppDispatch();

  const transcriptView =
    getTranscriptSequenceViewFromSearchParams(searchParams);

  const sequenceSettings = useAppSelector((state) =>
    getSequenceSettings(state, {
      type: 'transcript',
      genomeId: genomeId ?? '',
      transcriptId: transcriptId ?? '',
      sequenceView: transcriptView
    })
  );

  const { currentData: transcriptInfo, isFetching: isFetchingTranscriptInfo } =
    useTranscriptInfoQuery({
      genomeId: genomeId ?? '',
      stableId: transcriptId ?? ''
    });
  const { currentData } = useTranscriptSidebarPanelsQuery({
    genomeId: genomeId ?? '',
    transcriptId: transcriptId ?? '',
    sequenceType: transcriptView
  });

  const onSettingsChange = useCallback(
    (options: SequenceSettings['options']) => {
      if (!genomeId || !transcriptId) {
        // this shouldn't be possible
        return;
      }

      dispatch(
        updateSequenceSettings({
          type: 'transcript',
          genomeId,
          transcriptId,
          sequenceView: transcriptView,
          options
        })
      );
    },
    [dispatch, genomeId, transcriptId, transcriptView]
  );

  if (isFetchingTranscriptInfo) {
    return <SidebarLoader />;
  }
  if (!transcriptInfo || !genomeIdForUrl) {
    return null;
  }

  const { transcript } = transcriptInfo;

  const geneIdForUrl = buildFocusIdForUrl({
    type: 'gene',
    objectId: transcript.gene_unversioned_stable_id
  });
  const genomeBrowserGeneUrl = urlFor.browser({
    genomeId: genomeIdForUrl,
    focus: geneIdForUrl
  });
  const featureExplorerGeneUrl = urlFor.entityViewer({
    genomeId: genomeIdForUrl,
    entityId: geneIdForUrl
  });
  const sequenceViewerGeenUrl = urlFor.sequenceViewer({
    genomeId: genomeIdForUrl,
    focusObject: geneIdForUrl
  });

  let transcriptDesignation: string | null = null;
  if (transcript.mane_tag) {
    transcriptDesignation = transcript.mane_tag;
  } else if (transcript.is_canonical) {
    transcriptDesignation = 'Ensembl canonical';
  }

  return (
    <div>
      <div className={styles.focusInfoContainer}>
        <div className={styles.focusInfoSection}>
          {transcriptView === 'protein' && transcript.protein_stable_id && (
            <div className={styles.labelledRow}>
              <span className={styles.label}>Protein</span>
              <span className={styles.strong}>
                {transcript.protein_stable_id}
              </span>
            </div>
          )}

          <div className={styles.labelledRow}>
            <span className={styles.label}>Transcript</span>
            <span className={styles.strong}>{transcript.stable_id}</span>
          </div>
          <div className={styles.labelledRow}>
            <span className={styles.label}>Biotype</span>
            <span>{transcript.biotype}</span>
          </div>

          {transcriptDesignation && (
            <div className={styles.labelledRow}>
              <span>{transcriptDesignation}</span>
            </div>
          )}
        </div>

        <SidebarSectionHeading>Gene</SidebarSectionHeading>

        <div className={styles.focusInfoSection}>
          <GeneName
            stable_id={transcript.gene_stable_id}
            symbol={transcript.gene_symbol}
          />

          <ViewInApp
            links={{
              genomeBrowser: { url: genomeBrowserGeneUrl },
              entityViewer: { url: featureExplorerGeneUrl },
              sequenceViewer: { url: sequenceViewerGeenUrl }
            }}
            theme="light"
            className={styles.viewInApp}
          />
        </div>
      </div>

      {currentData && sequenceSettings?.options && (
        <SequenceSidebarPanels
          key={`${genomeId}:${transcriptId}:${transcriptView}`}
          panels={currentData.panels}
          appliedSettings={sequenceSettings.options}
          onSettingsChange={onSettingsChange}
        />
      )}
    </div>
  );
};

export default TranscriptSequenceSidebar;
