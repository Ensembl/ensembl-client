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
  Subject,
  of,
  from,
  switchMap,
  scan,
  startWith,
  shareReplay,
  type Observable
} from 'rxjs';

import { MAX_VIEWABLE_LOCATION_SIZE } from 'src/content/app/sequence-viewer/constants/sequence-viewer-location-constants';

import { validateGenomicLocation } from 'src/content/app/genome-browser/helpers/browserHelper';
import { parseFocusIdFromUrl } from 'src/shared/helpers/focusObjectHelpers';
import { getGenomicLocationFromString } from 'src/shared/helpers/genomicLocationHelpers';

import { fetchGenomeSummary } from 'src/shared/state/genome/genomeApiSlice';
import {
  fetchGeneInfo,
  fetchTranscriptInfo
} from 'src/content/app/sequence-viewer/state/api/sequenceViewerApiSlice';

import type { GenomicLocation } from 'src/shared/helpers/genomicLocationHelpers';
import type { AppDispatch } from 'src/store';

/**
 * An observable rxjs stream that receives relevant url fragments,
 * performs necessary validations, and updates the state
 */

type ParsedLocationFocus = {
  type: 'location';
  objectId: string;
} & GenomicLocation;

type ParsedFocusObjectId =
  | {
      type: 'gene' | 'transcript';
      objectId: string;
    }
  | ParsedLocationFocus;

export type State = {
  genomeIdInUrl: string | null;
  genomeId: string | null; // <-- disambiguated genome id retrieved from the 'explain' endpoint of the metadata api
  genomeIdForUrl: string | null;
  focusObjectIdInUrl: string | null;
  parsedFocusObjectId: ParsedFocusObjectId | null;
  isValidating: boolean;
  isMissingGenomeId: boolean;
  isMissingFocusObject: boolean;
  isLocationOverLimit: boolean;
};

type ValidationStartedAction = {
  type: 'validation-started';
  genomeIdInUrl: string | null;
  focusObjectIdInUrl: string | null;
};

type ResolvedGenome = {
  genomeIdInUrl: string | null;
  genomeId: string | null; // <-- disambiguated genome id retrieved from the 'explain' endpoint of the metadata api
  genomeIdForUrl: string | null;
};

type ValidationResultAction =
  | { type: 'no-genome'; focusObjectIdInUrl: string | null }
  | {
      type: 'genome-not-found';
      genomeIdInUrl: string;
      focusObjectIdInUrl: string | null;
    }
  | ({ type: 'no-focus'; focusObjectIdInUrl: string | null } & ResolvedGenome)
  | ({ type: 'invalid-focus'; focusObjectIdInUrl: string } & ResolvedGenome)
  | ({
      type: 'location-over-limit';
      focusObjectIdInUrl: string;
      parsedFocusObjectId: ParsedLocationFocus;
    } & ResolvedGenome)
  | ({
      type: 'validated';
      focusObjectIdInUrl: string;
      parsedFocusObjectId: ParsedFocusObjectId;
    } & ResolvedGenome);

type Action = ValidationStartedAction | ValidationResultAction;

type InputParams = {
  genomeIdInUrl: string | null;
  focusObjectIdInUrl: string | null;
  reduxDispatch: AppDispatch; // to make http requests using redux-toolkit-query, which provides caching
};

/**
 * Validation logic:
 *
 * Check if there is a genome id in the params
 * If not: update the state: genomeId is null; and other ids can be set to null; no need to validate further.
 *
 * If there is a genome id in the url params, validate it via the metadata api to disambiguate the id.
 * If the genome id is valid, this provides information for the following fields:
 * - genomeId (disambiguated genome uuid)
 * - genomeIdForUrl (genome tag or, if absent, genome uuid)
 *
 * If there is a focus id, continue with the validation:
 * - For gene or transcript, check if it exists via the annotated sequence server api,
 *   using the fetchGeneInfo or fetchTranscriptInfo function. If it does, populate parsedFocusObjectId
 *   with the validated id
 * - For location, check that it can be parsed into its constituent parts,
 *   validate that it exists within the genome, and confirm that the location does not exceed
 *   the limit set in MAX_VIEWABLE_LOCATION_SIZE. If validation succeeds, populate parsedFocusObjectId
 *   with information about the location
 *
 */

const validateSyncOrAsync = (
  params: InputParams
): ValidationResultAction | Promise<ValidationResultAction> => {
  if (!params.genomeIdInUrl) {
    return {
      type: 'no-genome',
      focusObjectIdInUrl: params.focusObjectIdInUrl
    };
  }

  // typescript is being annoying here: if we just pass params to validateAsync,
  // it forgets that, according to the check we just made, params.genomeIdInUrl by this point must be a string
  return validateAsync({
    ...params,
    genomeIdInUrl: params.genomeIdInUrl
  });
};

const validateAsync = async (
  params: Omit<InputParams, 'genomeIdInUrl'> & { genomeIdInUrl: string }
): Promise<ValidationResultAction> => {
  // Check that genome id in url is valid
  const { genomeIdInUrl, focusObjectIdInUrl, reduxDispatch } = params;
  const { data: genomeInfo, error: genomeInfoError } = await reduxDispatch(
    fetchGenomeSummary.initiate(genomeIdInUrl, { subscribe: false })
  );

  if (!genomeInfo || genomeInfoError) {
    return {
      type: 'genome-not-found',
      genomeIdInUrl,
      focusObjectIdInUrl
    };
  }

  const genomeId = genomeInfo.genome_id;
  const genomeIdForUrl = genomeInfo.genome_tag ?? genomeId;

  if (!focusObjectIdInUrl) {
    return {
      type: 'no-focus',
      genomeIdInUrl,
      focusObjectIdInUrl,
      genomeId,
      genomeIdForUrl
    };
  }

  // Check that the focus in url is valid
  let parsedFocusObjectId: { type: string; objectId: string };
  const focusActionFields = {
    focusObjectIdInUrl,
    genomeIdInUrl,
    genomeId,
    genomeIdForUrl
  };
  const invalidFocusAction = {
    type: 'invalid-focus',
    ...focusActionFields
  } as const;
  try {
    parsedFocusObjectId = parseFocusIdFromUrl(focusObjectIdInUrl);
  } catch {
    return invalidFocusAction;
  }

  if (parsedFocusObjectId.type === 'gene') {
    const { data: geneInfo } = await reduxDispatch(
      fetchGeneInfo.initiate(
        {
          genomeId,
          stableId: parsedFocusObjectId.objectId
        },
        {
          subscribe: false
        }
      )
    );
    if (!geneInfo) {
      return invalidFocusAction;
    }
    return {
      type: 'validated',
      parsedFocusObjectId: parsedFocusObjectId as ParsedFocusObjectId,
      ...focusActionFields
    };
  } else if (parsedFocusObjectId.type === 'transcript') {
    const { data: transcriptInfo } = await reduxDispatch(
      fetchTranscriptInfo.initiate(
        {
          genomeId,
          stableId: parsedFocusObjectId.objectId
        },
        {
          subscribe: false
        }
      )
    );
    if (!transcriptInfo) {
      return invalidFocusAction;
    }
    return {
      type: 'validated',
      parsedFocusObjectId: parsedFocusObjectId as ParsedFocusObjectId,
      ...focusActionFields
    };
  } else if (parsedFocusObjectId.type === 'location') {
    try {
      const validationResponse = await validateGenomicLocation({
        genomeId,
        location: parsedFocusObjectId.objectId
      });
      if (!validationResponse.location) {
        throw new Error('Invalid location');
      }
      const parsedLocation = getGenomicLocationFromString(
        validationResponse.location
      );
      const locationSize = parsedLocation.end - parsedLocation.start + 1;

      if (locationSize > MAX_VIEWABLE_LOCATION_SIZE) {
        return {
          type: 'location-over-limit',
          parsedFocusObjectId: {
            type: 'location',
            objectId: parsedFocusObjectId.objectId,
            ...parsedLocation
          },
          ...focusActionFields
        };
      }

      return {
        type: 'validated',
        parsedFocusObjectId: {
          type: 'location',
          objectId: validationResponse.location,
          ...parsedLocation
        },
        ...focusActionFields
      };
    } catch {
      return invalidFocusAction;
    }
  } else {
    return invalidFocusAction;
  }
};

// State update logic
export const initialState: State = {
  genomeIdInUrl: null,
  genomeId: null,
  genomeIdForUrl: null,
  focusObjectIdInUrl: null,
  parsedFocusObjectId: null,
  isValidating: false,
  isMissingGenomeId: false,
  isMissingFocusObject: false,
  isLocationOverLimit: false
};

const stateReducer = (state: State, action: Action): State => {
  switch (action.type) {
    case 'validation-started': {
      const isSameGenome =
        action.genomeIdInUrl !== null &&
        action.genomeIdInUrl === state.genomeIdInUrl;

      return {
        ...initialState,
        genomeIdInUrl: action.genomeIdInUrl,
        focusObjectIdInUrl: action.focusObjectIdInUrl,
        genomeId: isSameGenome ? state.genomeId : null,
        genomeIdForUrl: isSameGenome ? state.genomeIdForUrl : null,
        isValidating: true
      };
    }
    case 'no-genome':
      return {
        ...initialState,
        focusObjectIdInUrl: action.focusObjectIdInUrl
      };
    case 'genome-not-found':
      return {
        ...initialState,
        genomeIdInUrl: action.genomeIdInUrl,
        focusObjectIdInUrl: action.focusObjectIdInUrl,
        isMissingGenomeId: true
      };
    case 'no-focus':
      return {
        ...initialState,
        genomeIdInUrl: action.genomeIdInUrl,
        focusObjectIdInUrl: action.focusObjectIdInUrl,
        genomeId: action.genomeId,
        genomeIdForUrl: action.genomeIdForUrl
      };
    case 'invalid-focus':
      return {
        ...initialState,
        genomeIdInUrl: action.genomeIdInUrl,
        genomeId: action.genomeId,
        genomeIdForUrl: action.genomeIdForUrl,
        focusObjectIdInUrl: action.focusObjectIdInUrl,
        isMissingFocusObject: true
      };
    case 'location-over-limit':
      return {
        ...initialState,
        genomeIdInUrl: action.genomeIdInUrl,
        genomeId: action.genomeId,
        genomeIdForUrl: action.genomeIdForUrl,
        focusObjectIdInUrl: action.focusObjectIdInUrl,
        parsedFocusObjectId: action.parsedFocusObjectId,
        isLocationOverLimit: true
      };
    case 'validated':
      return {
        ...initialState,
        genomeIdInUrl: action.genomeIdInUrl,
        genomeId: action.genomeId,
        genomeIdForUrl: action.genomeIdForUrl,
        focusObjectIdInUrl: action.focusObjectIdInUrl,
        parsedFocusObjectId: action.parsedFocusObjectId
      };
    default:
      return state;
  }
};

// Observables
//

const input$ = new Subject<InputParams>();

const action$ = input$.pipe(
  switchMap((input): Observable<Action> => {
    const result = validateSyncOrAsync(input);

    // the synchronous branch
    if (!(result instanceof Promise)) {
      return of(result);
    }

    const started: ValidationStartedAction = {
      type: 'validation-started',
      genomeIdInUrl: input.genomeIdInUrl,
      focusObjectIdInUrl: input.focusObjectIdInUrl
    };

    return from(result).pipe(startWith(started));
  })
);

export const validateUrlParameters = (input: InputParams) => {
  input$.next(input);
};

const state$ = action$.pipe(scan(stateReducer, initialState), shareReplay(1));

export class Store {
  static #snapshot: State = initialState;

  // initialisation block
  static {
    state$.subscribe((state) => {
      this.#snapshot = state;
    });
  }

  static subscribe = (fn: (state: State) => void) => {
    const subscription = state$.subscribe((state) => {
      fn(state);
    });
    return () => subscription.unsubscribe();
  };

  static getSnapshot = () => {
    return this.#snapshot;
  };
}
