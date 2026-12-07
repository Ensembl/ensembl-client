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

import { MAX_VIEWABLE_LOCATION_SIZE } from 'src/content/app/sequence-viewer/constants/sequence-viewer-location-constants';

import { formatNumber } from 'src/shared/helpers/formatters/numberFormatter';
import { getDisplayName } from 'src/shared/components/selected-species/selectedSpeciesHelpers';

import useSequenceViewerIds from 'src/content/app/sequence-viewer/hooks/useSequenceViewerIds';
import useSequenceViewerSearch from '../sequence-viewer-search/useSequenceViewerSearch';

import AlertButton from 'src/shared/components/alert-button/AlertButton';
import SequenceViewerSearchForm from '../sequence-viewer-search/SequenceViewerSearchForm';
import SequenceViewerSearchResults from '../sequence-viewer-search/SequenceViewerSearchResults';

import type { BriefGenomeSummary } from 'src/shared/state/genome/genomeTypes';

import errorStyles from 'src/shared/components/error-screen/url-errors/UrlError.module.css';
import styles from './ErrorScreen.module.css';

type InvalidFocusProps = {
  errorType: 'invalid-focus';
  focus: string;
  genome: BriefGenomeSummary | null;
};

type LocationOverLimitProps = {
  errorType: 'location-over-limit';
  requestedLocation: string;
  genome: BriefGenomeSummary | null;
};

type Props = InvalidFocusProps | LocationOverLimitProps;

const FocusError = (props: Props) => {
  const { genome, errorType } = props;
  const { genomeId, genomeIdForUrl } = useSequenceViewerIds();
  const {
    state: searchState,
    submit,
    clearLocationValidation
  } = useSequenceViewerSearch({
    genomeId,
    genomeIdForUrl
  });
  const genomeLabel = genome
    ? `${getDisplayName(genome)} (${genome.assembly.name})`
    : 'this genome';

  return (
    <div className={styles.container}>
      <div className={errorStyles.topBar} />
      <div className={styles.scrollableContainer}>
        <div className={errorStyles.main}>
          <AlertButton className={errorStyles.alertButton} />

          {errorType === 'invalid-focus' && (
            <InvalidFocusErrorMessage
              genomeLabel={genomeLabel}
              focus={props.focus}
            />
          )}
          {errorType === 'location-over-limit' && (
            <LocationOverLimitErrorMessage
              requestedLocation={props.requestedLocation}
            />
          )}

          <div className={styles.suggestion}>
            To view the sequence of a genomic locus, gene or transcript in{' '}
            {genomeLabel}, use the search field below.
          </div>
          <div className={styles.search}>
            <SequenceViewerSearchForm
              state={searchState}
              onSubmit={submit}
              onInput={clearLocationValidation}
            />
            {(searchState.status === 'searching-features' ||
              searchState.status === 'feature-results') &&
              genomeIdForUrl && (
                <div className={styles.results}>
                  <SequenceViewerSearchResults
                    state={searchState}
                    genomeIdForUrl={genomeIdForUrl}
                  />
                </div>
              )}
          </div>
        </div>
      </div>
    </div>
  );
};

const LocationOverLimitErrorMessage = ({
  requestedLocation
}: {
  requestedLocation: string;
}) => {
  return (
    <div className={errorStyles.errorMessage}>
      <div>The requested location {requestedLocation} is too large.</div>
      <div>
        A genomic location should be no larger than{' '}
        {formatNumber(MAX_VIEWABLE_LOCATION_SIZE)} bp.
      </div>
    </div>
  );
};

const InvalidFocusErrorMessage = ({
  focus,
  genomeLabel
}: {
  focus: string;
  genomeLabel: string;
}) => {
  return (
    <div className={errorStyles.errorMessage}>
      We do not recognise "{focus}" in {genomeLabel}.
    </div>
  );
};

export default FocusError;
