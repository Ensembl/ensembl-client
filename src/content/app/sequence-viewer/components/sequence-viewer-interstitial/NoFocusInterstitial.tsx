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

import useSequenceViewerIds from 'src/content/app/sequence-viewer/hooks/useSequenceViewerIds';
import { useExampleObjectsForGenomeQuery } from 'src/shared/state/genome/genomeApiSlice';

import { CircleLoader } from 'src/shared/components/loader';

import useSequenceViewerSearch from '../sequence-viewer-search/useSequenceViewerSearch';
import SequenceViewerSearchForm from '../sequence-viewer-search/SequenceViewerSearchForm';
import SequenceViewerSearchResults from '../sequence-viewer-search/SequenceViewerSearchResults';

import styles from './NoFocusInterstitial.module.css';

const NoFocusInterstitial = () => {
  const { genomeIdInUrl, genomeId, genomeIdForUrl } = useSequenceViewerIds();
  const { state, submit, clearLocationValidation } = useSequenceViewerSearch({
    genomeId,
    genomeIdForUrl
  });

  return (
    <div className={styles.container}>
      <div className={styles.topPanel}>
        <SequenceViewerSearchForm
          state={state}
          onSubmit={submit}
          onInput={clearLocationValidation}
        />
      </div>
      {state.status === 'idle' && genomeIdInUrl && (
        <ExampleLinks genomeIdForUrl={genomeIdInUrl} genomeId={genomeId} />
      )}
      {(state.status === 'searching-features' ||
        state.status === 'feature-results') &&
        genomeIdForUrl && (
          <div className={styles.results}>
            <SequenceViewerSearchResults
              state={state}
              genomeIdForUrl={genomeIdForUrl}
            />
          </div>
        )}
    </div>
  );
};

const allowedExampleObjectTypes = ['gene', 'location'];

const ExampleLinks = ({
  genomeId,
  genomeIdForUrl
}: {
  genomeId: string | null;
  genomeIdForUrl: string;
}) => {
  const { currentData, isLoading } = useExampleObjectsForGenomeQuery(
    genomeId ?? '',
    {
      skip: !genomeId
    }
  );

  if (isLoading) {
    return (
      <div className={styles.exampleLinks}>
        <CircleLoader />
      </div>
    );
  }

  const exampleFocusObjects = (currentData || []).filter((obj) =>
    allowedExampleObjectTypes.includes(obj.type)
  );

  const exampleLinks = exampleFocusObjects.map((exampleObject) => {
    const focusId = buildFocusIdForUrl({
      type: exampleObject.type,
      objectId: exampleObject.id
    });
    const path = urlFor.sequenceViewer({
      genomeId: genomeIdForUrl,
      focusObject: focusId
    });

    return (
      <div key={exampleObject.id}>
        <Link to={path} replace>
          Example {exampleObject.type}
        </Link>
      </div>
    );
  });

  return <div className={styles.exampleLinks}>{exampleLinks}</div>;
};

export default NoFocusInterstitial;
