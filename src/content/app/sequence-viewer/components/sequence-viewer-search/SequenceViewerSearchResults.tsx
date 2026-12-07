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

import * as urlFor from 'src/shared/helpers/urlHelper';
import { buildFocusIdForUrl } from 'src/shared/helpers/focusObjectHelpers';

import { CircleLoader } from 'src/shared/components/loader';
import GeneName from 'src/shared/components/gene-name/GeneName';

import type {
  GeneSearchMatch,
  TranscriptSearchMatch
} from 'src/shared/types/search-api/search-match';
import type { SequenceViewerSearchState } from './useSequenceViewerSearch';

import styles from './SequenceViewerSearch.module.css';

type Props = {
  state: SequenceViewerSearchState;
  genomeIdForUrl: string;
};

const SequenceViewerSearchResults = ({ state, genomeIdForUrl }: Props) => (
  <div aria-live="polite" aria-busy={state.status === 'searching-features'}>
    {state.status === 'searching-features' && <CircleLoader size="small" />}
    {state.status === 'feature-results' && (
      <>
        <section className={styles.searchResultsSection}>
          <div className={styles.searchResultsSectionHeading}>
            Gene search results
          </div>
          {state.genes.length ? (
            state.genes.map((match) => (
              <GeneLink
                key={match.stable_id}
                genomeIdForUrl={genomeIdForUrl}
                searchMatch={match}
              />
            ))
          ) : (
            <div className={styles.noSearchResults}>No gene matches</div>
          )}
        </section>
        <section className={styles.searchResultsSection}>
          <div className={styles.searchResultsSectionHeading}>
            Transcript search results
          </div>
          {state.transcripts.length ? (
            state.transcripts.map((match) => (
              <TranscriptLink
                key={match.stable_id}
                genomeIdForUrl={genomeIdForUrl}
                searchMatch={match}
              />
            ))
          ) : (
            <div className={styles.noSearchResults}>No transcript matches</div>
          )}
        </section>
      </>
    )}
  </div>
);

const GeneLink = ({
  genomeIdForUrl,
  searchMatch
}: {
  genomeIdForUrl: string;
  searchMatch: GeneSearchMatch;
}) => {
  const focusIdForUrl = buildFocusIdForUrl({
    type: 'gene',
    objectId: searchMatch.unversioned_stable_id
  });
  const url = urlFor.sequenceViewer({
    genomeId: genomeIdForUrl,
    focusObject: focusIdForUrl
  });

  return (
    <Link to={url}>
      <GeneName stable_id={searchMatch.stable_id} symbol={searchMatch.symbol} />
    </Link>
  );
};

const TranscriptLink = ({
  genomeIdForUrl,
  searchMatch
}: {
  genomeIdForUrl: string;
  searchMatch: TranscriptSearchMatch;
}) => {
  const focusIdForUrl = buildFocusIdForUrl({
    type: 'transcript',
    objectId: searchMatch.unversioned_stable_id
  });
  const url = urlFor.sequenceViewer({
    genomeId: genomeIdForUrl,
    focusObject: focusIdForUrl
  });

  return <Link to={url}>{searchMatch.stable_id}</Link>;
};

export default SequenceViewerSearchResults;
