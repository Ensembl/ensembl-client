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

import { useSyncExternalStore, useEffect } from 'react';
import { useLocation } from 'react-router';

import { useAppDispatch } from 'src/store';

import { useUrlParams } from 'src/shared/hooks/useUrlParams';

import {
  initialState,
  validateUrlParameters,
  Store as UrlParamsStore
} from './parsedUrlParamsStore';

const useParsedSequenceViewerUrl = () => {
  const urlParams = useUrlParams<'genomeId'>('/sequence-viewer/:genomeId');
  const genomeIdInUrl = urlParams.genomeId ?? null;
  const { search } = useLocation();
  const urlSearchParams = new URLSearchParams(search);
  const focusObjectIdInUrl = urlSearchParams.get('focus');
  const reduxDispatch = useAppDispatch();

  const parsedUrlParams = useSyncExternalStore(
    UrlParamsStore.subscribe,
    UrlParamsStore.getSnapshot
  );

  useEffect(() => {
    validateUrlParameters({
      genomeIdInUrl,
      focusObjectIdInUrl,
      reduxDispatch
    });
  }, [genomeIdInUrl, focusObjectIdInUrl, reduxDispatch]);

  if (
    parsedUrlParams.genomeIdInUrl === genomeIdInUrl &&
    parsedUrlParams.focusObjectIdInUrl === focusObjectIdInUrl
  ) {
    return parsedUrlParams;
  }

  // Navigation can render before the validation effect publishes a new snapshot.
  return {
    ...initialState,
    genomeIdInUrl,
    focusObjectIdInUrl,
    isValidating: true
  };
};

export default useParsedSequenceViewerUrl;
