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

import { Link } from 'react-router';
import classNames from 'classnames';

import { useAppDispatch } from 'src/store';
import useGeneViewIds from 'src/content/app/entity-viewer/gene-view/hooks/useGeneViewIds';

import { formatNumber } from 'src/shared/helpers/formatters/numberFormatter';
import { getFormattedLocation } from 'src/shared/helpers/formatters/regionFormatter';
import {
  isProteinCodingTranscript,
  getFeatureCoordinates,
  getRegionName,
  getNumberOfCodingExons,
  getSplicedRNALength,
  getProductAminoAcidLength
} from 'src/content/app/entity-viewer/shared/helpers/entity-helpers';
import * as urlFor from 'src/shared/helpers/urlHelper';
import { buildFocusIdForUrl } from 'src/shared/helpers/focusObjectHelpers';
import { getTranscriptMetadata } from 'src/content/app/entity-viewer/shared/components/default-transcript-label/TranscriptQualityLabel';

import { InstantDownloadTranscript } from 'src/shared/components/instant-download';
import ViewInApp from 'src/shared/components/view-in-app/ViewInApp';
import ShowHide from 'src/shared/components/show-hide/ShowHide';
import ExternalReference from 'src/shared/components/external-reference/ExternalReference';

import {
  toggleTranscriptDownload,
  toggleTranscriptMoreInfo
} from 'src/content/app/entity-viewer/state/gene-view/transcripts/geneViewTranscriptsSlice';

import { View } from 'src/content/app/entity-viewer/state/gene-view/view/geneViewViewSlice';
import type { TrackTranscriptDownloadPayload } from 'src/shared/components/instant-download/instant-download-transcript/InstantDownloadTranscript';
import type {
  DefaultEntityViewerGene,
  DefaultEntityViewerTranscript
} from 'src/content/app/entity-viewer/state/api/queries/defaultGeneQuery';

import useEntityViewerAnalytics from 'src/content/app/entity-viewer/hooks/useEntityViewerAnalytics';

import transcriptsListStyles from '../DefaultTranscriptsList.module.css';
import styles from './TranscriptsListItemInfo.module.css';

export type TranscriptsListItemInfoProps = {
  gene: DefaultEntityViewerGene;
  transcript: DefaultEntityViewerTranscript;
  expandDownload: boolean;
  expandMoreInfo: boolean;
};

export const TranscriptsListItemInfo = (
  props: TranscriptsListItemInfoProps
) => {
  const { activeGenomeId, genomeIdInUrl, entityIdInUrl } = useGeneViewIds();
  const { transcript } = props;

  const dispatch = useAppDispatch();

  const {
    trackTranscriptMoreInfoToggle,
    trackExternalLinkClickInTranscriptList,
    trackInstantDownloadTranscriptList
  } = useEntityViewerAnalytics();

  const handleTranscriptMoreInfoClick = () => {
    dispatch(toggleTranscriptMoreInfo(transcript.stable_id));

    const qualityLabel = getTranscriptMetadata(transcript)?.label;
    trackTranscriptMoreInfoToggle(qualityLabel, transcript.stable_id);
  };

  const onDownload = (
    payload: TrackTranscriptDownloadPayload,
    downloadStatus: 'success' | 'failure'
  ) => {
    const geneDownloadOptions = Object.entries(payload.options.gene)
      .filter(([, isSelected]) => isSelected)
      .map(([key]) => `gene_${key}`);

    const transcriptDownloadOptions = Object.entries(payload.options.transcript)
      .filter(([, isSelected]) => isSelected)
      .map(([key]) => `transcript_${key}`);

    trackInstantDownloadTranscriptList({
      geneSymbol: props.gene.symbol ?? props.gene.stable_id,
      transcriptId: payload.transcriptId,
      options: [...geneDownloadOptions, ...transcriptDownloadOptions],
      downloadStatus
    });
  };

  const handleExternalReferenceClick = (linkLabel: string) => {
    trackExternalLinkClickInTranscriptList(linkLabel);
  };

  const getTranscriptLocation = () => {
    const { start, end } = getFeatureCoordinates(transcript);
    const chromosome = getRegionName(transcript);

    return getFormattedLocation({
      chromosome,
      start,
      end
    });
  };

  const splicedRNALength = formatNumber(getSplicedRNALength(transcript));

  const aminoAcidLength = formatNumber(getProductAminoAcidLength(transcript));

  const mainStyles = classNames(transcriptsListStyles.row, styles.listItemInfo);
  const midStyles = classNames(transcriptsListStyles.middle, styles.middle);
  const transcriptCCDS = transcript.external_references.find(
    (xref) => xref.source.name === 'CCDS'
  );
  const transcriptNCBI = transcript.metadata.mane?.ncbi_transcript;

  const hasRelevantMetadata = (
    ['gencode_primary', 'gencode_basic', 'tsl', 'appris'] as const
  ).some((key) => transcript.metadata[key]);

  const getLinkToProteinView = (proteinStableId: string) => {
    const proteinViewUrl = urlFor.entityViewer({
      genomeId: genomeIdInUrl,
      entityId: entityIdInUrl,
      view: View.PROTEIN,
      proteinId: proteinStableId
    });

    return <Link to={proteinViewUrl}>{proteinStableId}</Link>;
  };

  const getBrowserLink = () => {
    return urlFor.browser({
      genomeId: genomeIdInUrl,
      focus: buildFocusIdForUrl({
        type: 'transcript',
        objectId: transcript.unversioned_stable_id
      })
    });
  };

  const getEntityViewerLink = () => {
    return urlFor.entityViewer({
      genomeId: genomeIdInUrl,
      entityId: buildFocusIdForUrl({
        type: 'transcript',
        objectId: transcript.unversioned_stable_id
      })
    });
  };

  const getSequenceViewerLink = () => {
    return urlFor.sequenceViewer({
      genomeId: genomeIdInUrl,
      focusObject: buildFocusIdForUrl({
        type: 'transcript',
        objectId: transcript.unversioned_stable_id
      })
    });
  };

  const handleDownloadLinkClick = () => {
    dispatch(toggleTranscriptDownload(transcript.stable_id));
  };

  const moreInfoContent = () => {
    return (
      <>
        {hasRelevantMetadata && (
          <div className={styles.moreInfoColumn}>
            {transcript.metadata.gencode_primary?.label && (
              <div>{transcript.metadata.gencode_primary?.label}</div>
            )}
            {transcript.metadata.gencode_basic?.label && (
              <div>{transcript.metadata.gencode_basic?.label}</div>
            )}
            {transcript.metadata?.tsl && (
              <div>{transcript.metadata.tsl?.label}</div>
            )}
            {transcript.metadata?.appris && (
              <div>{transcript.metadata.appris?.label}</div>
            )}
          </div>
        )}
        {(!!transcriptCCDS || !!transcriptNCBI) && (
          <div className={styles.moreInfoColumn}>
            {!!transcriptNCBI && (
              <ExternalReference
                label="RefSeq match"
                to={transcriptNCBI.url}
                onClick={() => handleExternalReferenceClick('RefSeq match')}
              >
                <span className={styles.externalRefLink}>
                  {transcriptNCBI.id}
                </span>
              </ExternalReference>
            )}
            {transcriptCCDS?.url && (
              <ExternalReference
                label="CCDS"
                to={transcriptCCDS.url}
                onClick={() => handleExternalReferenceClick('CCDS')}
              >
                <span className={styles.externalRefLink}>
                  {transcriptCCDS.accession_id}
                </span>
              </ExternalReference>
            )}
          </div>
        )}
      </>
    );
  };
  const proteinIdClasses = classNames(styles.normalText, styles.wrapText);
  const product = transcript.product_generating_contexts[0].product;
  return (
    <div className={mainStyles}>
      <div className={transcriptsListStyles.left}></div>
      <div className={midStyles}>
        <div className={styles.topLeft}>
          <div>
            Biotype{' '}
            <span className={styles.normalText}>
              {transcript.metadata.biotype.label}
            </span>
          </div>
          <div>{getTranscriptLocation()}</div>
        </div>
        <div className={styles.topMiddle}>
          {isProteinCodingTranscript(transcript) && (
            <>
              <div className={styles.normalText} data-test-id="proteinLength">
                {aminoAcidLength} aa
              </div>
              <div className={proteinIdClasses}>
                {product && getLinkToProteinView(product?.stable_id)}
              </div>
            </>
          )}
        </div>
        <div className={styles.topRight}>
          <div>
            Combined exon length{' '}
            <span className={styles.normalText}>{splicedRNALength}</span> bp
          </div>
          <div>
            Coding exons{' '}
            <span className={styles.normalText}>
              {getNumberOfCodingExons(transcript)}
            </span>{' '}
            of {transcript.spliced_exons.length}
          </div>
        </div>

        {(hasRelevantMetadata || !!transcriptCCDS) && (
          <ShowHide
            onClick={handleTranscriptMoreInfoClick}
            label="More information"
            isExpanded={props.expandMoreInfo}
            className={styles.moreInformationLink}
          />
        )}

        {props.expandMoreInfo && (
          <div className={styles.moreInformation}>{moreInfoContent()}</div>
        )}

        <ShowHide
          onClick={handleDownloadLinkClick}
          label="Download"
          isExpanded={props.expandDownload}
          className={styles.downloadLink}
        />
        {props.expandDownload && (
          <div className={styles.download}>
            <InstantDownloadTranscript
              genomeId={activeGenomeId as string}
              transcript={{
                id: transcript.stable_id,
                isProteinCoding: isProteinCodingTranscript(transcript)
              }}
              gene={{ id: props.gene.stable_id }}
              onDownloadSuccess={(payload) => onDownload(payload, 'success')}
              onDownloadFailure={(payload) => onDownload(payload, 'failure')}
            />
          </div>
        )}
      </div>
      <div className={transcriptsListStyles.right}>
        <div className={styles.viewInApp}>
          <ViewInApp
            theme="dark"
            links={{
              genomeBrowser: { url: getBrowserLink() },
              entityViewer: { url: getEntityViewerLink() },
              sequenceViewer: { url: getSequenceViewerLink() }
            }}
          />
        </div>
      </div>
    </div>
  );
};

export default TranscriptsListItemInfo;
