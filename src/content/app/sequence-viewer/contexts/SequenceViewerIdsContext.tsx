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

import { createContext, type ReactNode } from 'react';

import useParsedSequenceViewerUrl from './useParsedSequenceViewerUrl';

import {
  initialState as parsedUrlParamsInitialState,
  type State as ParsedUrlParamsState
} from './parsedUrlParamsStore';

type SequenceViewerIdsContextType = ParsedUrlParamsState;

const defaultContext: SequenceViewerIdsContextType =
  parsedUrlParamsInitialState;

export const SequenceViewerIdsContext =
  createContext<SequenceViewerIdsContextType>(defaultContext);

export const SequenceViewerIdsContextProvider = ({
  children
}: {
  children: ReactNode;
}) => {
  const parsedUrlParams = useParsedSequenceViewerUrl();

  const contextValue: SequenceViewerIdsContextType = parsedUrlParams;

  return (
    <SequenceViewerIdsContext value={contextValue}>
      {children}
    </SequenceViewerIdsContext>
  );
};
