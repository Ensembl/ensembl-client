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

// import { useNavigate } from 'react-router';

// import * as urlFor from 'src/shared/helpers/urlHelper';

import { MAX_VIEWABLE_LOCATION_SIZE } from 'src/content/app/sequence-viewer/constants/sequence-viewer-location-constants';

import { formatNumber } from 'src/shared/helpers/formatters/numberFormatter';

import AlertButton from 'src/shared/components/alert-button/AlertButton';
import { PrimaryButton } from 'src/shared/components/button/Button';
import ShadedInput from 'src/shared/components/input/ShadedInput';

import type { BriefGenomeSummary } from 'src/shared/state/genome/genomeTypes';

import errorStyles from 'src/shared/components/error-screen/url-errors/UrlError.module.css';
import styles from './LocationOverLimit.module.css';

type Props = {
  genome: BriefGenomeSummary;
};

const LocationOverLimitError = (props: Props) => {
  const { genome } = props;

  const genomeName = genome.common_name ?? genome.scientific_name;
  const assemblyName = genome.assembly.name;

  return (
    <div>
      <div className={errorStyles.topBar} />
      <div className={errorStyles.main}>
        <AlertButton className={errorStyles.alertButton} />
        <div className={errorStyles.errorMessage}>
          A genomic location should be no larger than $
          {formatNumber(MAX_VIEWABLE_LOCATION_SIZE)} bp.
        </div>
        <div className={styles.suggestion}>
          Use the input below to enter an updated location, or to search a gene
          or a transcript for {genomeName} ({assemblyName}).
        </div>
        <div>
          <ShadedInput />
        </div>

        <div className={styles.continueButtonWrapper}>
          <PrimaryButton onClick={() => true}>Continue</PrimaryButton>
        </div>
      </div>
    </div>
  );
};

export default LocationOverLimitError;
