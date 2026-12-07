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

import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router';

import * as urlFor from 'src/shared/helpers/urlHelper';
import { buildFocusIdForUrl } from 'src/shared/helpers/focusObjectHelpers';
import { isLocationLikeInput } from 'src/shared/helpers/genomicLocationHelpers';
import {
  useLazySearchGenesQuery,
  useLazySearchTranscriptsQuery
} from 'src/shared/state/api-slices/searchApiSlice';

import { MAX_VIEWABLE_LOCATION_SIZE } from 'src/content/app/sequence-viewer/constants/sequence-viewer-location-constants';
import useValidatedLocation from '../location-search/useValidatedGenomicLocation';

import type {
  GeneSearchMatch,
  TranscriptSearchMatch
} from 'src/shared/types/search-api/search-match';

export type SequenceViewerSearchState =
  | { status: 'idle' }
  | { status: 'validating-location' }
  | { status: 'location-over-limit'; message: string }
  | { status: 'searching-features' }
  | {
      status: 'feature-results';
      genes: GeneSearchMatch[];
      transcripts: TranscriptSearchMatch[];
    };

const useSequenceViewerSearch = ({
  genomeId,
  genomeIdForUrl
}: {
  genomeId: string | null;
  genomeIdForUrl: string | null;
}) => {
  const navigate = useNavigate();
  const {
    validate,
    reset: clearLocationValidation,
    isValidating,
    errorMessage
  } = useValidatedLocation();
  const [featureSearchGenomeId, setFeatureSearchGenomeId] = useState<
    string | null
  >(null);
  const [triggerGeneSearch, geneSearch] = useLazySearchGenesQuery();
  const [triggerTranscriptSearch, transcriptSearch] =
    useLazySearchTranscriptsQuery();
  if (featureSearchGenomeId && featureSearchGenomeId !== genomeId) {
    setFeatureSearchGenomeId(null);
  }

  useEffect(() => {
    clearLocationValidation();
  }, [genomeId, clearLocationValidation]);

  const submit = async (input: string) => {
    const query = input.trim();
    if (!query || !genomeId) {
      return;
    }

    if (isLocationLikeInput(query)) {
      setFeatureSearchGenomeId(null);
      const outcome = await validate({
        genomeId,
        locationString: query,
        maxLocationSize: MAX_VIEWABLE_LOCATION_SIZE,
        onValidationSuccess: ({ locationString }) => {
          navigate(
            urlFor.sequenceViewer({
              genomeId: genomeIdForUrl ?? genomeId,
              focusObject: buildFocusIdForUrl({
                type: 'location',
                objectId: locationString
              })
            })
          );
        }
      });
      if (outcome !== 'invalid-location') {
        return;
      }
    }

    clearLocationValidation();
    setFeatureSearchGenomeId(genomeId);
    const searchParams = {
      genome_ids: [genomeId],
      query,
      page: 1,
      per_page: 50
    };
    triggerGeneSearch(searchParams);
    triggerTranscriptSearch(searchParams);
  };

  let state: SequenceViewerSearchState = { status: 'idle' };
  if (isValidating) {
    state = { status: 'validating-location' };
  } else if (
    featureSearchGenomeId &&
    featureSearchGenomeId === genomeId &&
    !geneSearch.isUninitialized &&
    !transcriptSearch.isUninitialized
  ) {
    state =
      geneSearch.isFetching || transcriptSearch.isFetching
        ? { status: 'searching-features' }
        : {
            status: 'feature-results',
            genes: geneSearch.currentData?.matches ?? [],
            transcripts: transcriptSearch.currentData?.matches ?? []
          };
  } else if (errorMessage) {
    state = { status: 'location-over-limit', message: errorMessage };
  }

  return { state, submit, clearLocationValidation };
};

export default useSequenceViewerSearch;
