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

import { useReducer, useRef, useEffect, useCallback } from 'react';

import { formatNumber } from 'src/shared/helpers/formatters/numberFormatter';
import { validateGenomicLocation } from 'src/content/app/genome-browser/helpers/browserHelper';
import { getGenomicLocationFromString } from 'src/shared/helpers/genomicLocationHelpers';

import type { GenomicLocation } from 'src/shared/helpers/genomicLocationHelpers';

/**
 * The purpose of this hook is to perform validation of genomic location string,
 * while exposing reactive values for whether validation is ongoing,
 * and also making sure to cancel stale requests.
 * NOTE: It might be worth moving this hook to shared hooks
 */

type ValidationParams = {
  locationString: string;
  genomeId: string;
  onValidationSuccess: (params: {
    genomeId: string;
    locationString: string;
  }) => void;
  maxLocationSize?: number;
};

type State = {
  isValidating: boolean;
  isValid: boolean;
  parsedLocation: GenomicLocation | null;
  locationString: string;
  errorMessage: string | null;
};

type ValidationStartedAction = {
  type: 'validation-started';
};

type ValidationSuccessAction = {
  type: 'validation-success';
  parsedLocation: GenomicLocation;
  locationString: string;
};

type ValidationErrorAction = {
  type: 'validation-error';
  locationString: string;
  errorMessage: string;
};

type ResetAction = {
  type: 'reset';
};

type Action =
  | ValidationStartedAction
  | ValidationSuccessAction
  | ValidationErrorAction
  | ResetAction;

const initialState: State = {
  isValidating: false,
  isValid: true,
  parsedLocation: null,
  locationString: '',
  errorMessage: null
};

const stateReducer = (state: State, action: Action): State => {
  switch (action.type) {
    case 'validation-started':
      return {
        ...initialState,
        isValidating: true
      };
    case 'validation-success':
      return {
        isValidating: false,
        isValid: true,
        parsedLocation: action.parsedLocation,
        locationString: action.locationString,
        errorMessage: null
      };
    case 'validation-error':
      return {
        isValidating: false,
        isValid: false,
        parsedLocation: null,
        locationString: action.locationString,
        errorMessage: action.errorMessage
      };
    case 'reset':
      return initialState;
    default:
      return state;
  }
};

const useValidatedLocation = () => {
  const [state, dispatch] = useReducer(stateReducer, initialState);
  const requestIdRef = useRef<symbol | null>(null);

  useEffect(() => {
    return () => {
      // By resetting on unmount, we are making sure that the validate function
      // will not cause any delayed navigation after the component has been unmounted,
      requestIdRef.current = null;
    };
  }, []);

  const validate = useCallback(async (params: ValidationParams) => {
    const { genomeId, locationString, maxLocationSize, onValidationSuccess } =
      params;
    const requestId = Symbol();
    requestIdRef.current = requestId;
    dispatch({ type: 'validation-started' });

    try {
      const validationResult = await validateGenomicLocation({
        location: locationString,
        genomeId
      });

      if (requestId !== requestIdRef.current) {
        // this validation request must have been superseded by a later validation request
        return;
      }

      const validatedLocation = validationResult.location;
      if (validatedLocation) {
        if (
          maxLocationSize &&
          isGreaterThanMaxLocationSize({
            locationString: validatedLocation,
            maxLocationSize
          })
        ) {
          dispatch({
            type: 'validation-error',
            errorMessage: getLocationTooLargeErrorMessage({
              maxSize: maxLocationSize
            }),
            locationString
          });
          return 'location-over-limit' as const;
        } else {
          dispatch({
            type: 'validation-success',
            parsedLocation: getGenomicLocationFromString(validatedLocation),
            locationString: validatedLocation
          });
          onValidationSuccess({
            genomeId,
            locationString: validatedLocation
          });
          return 'valid' as const;
        }
      } else throw new Error();
    } catch {
      if (requestId !== requestIdRef.current) {
        // this validation request must have been superseded by a later validation request
        return;
      }
      dispatch({
        type: 'validation-error',
        errorMessage: 'Invalid location',
        locationString
      });
      return 'invalid-location' as const;
    }
  }, []);

  const reset = useCallback(() => {
    // this should prevent any pending validation
    requestIdRef.current = null;
    dispatch({ type: 'reset' });
  }, []);

  return {
    ...state,
    validate,
    reset
  };
};

const isGreaterThanMaxLocationSize = ({
  locationString,
  maxLocationSize
}: {
  maxLocationSize: number;
  locationString: string;
}) => {
  // No need to worry about getGenomicLocationFromString throwing,
  // because the location string at this point is validated by the backend
  const parsedLocation = getGenomicLocationFromString(locationString);
  const { start, end } = parsedLocation;
  const locationSize = end - start + 1;
  return locationSize > maxLocationSize;
};

const getLocationTooLargeErrorMessage = ({ maxSize }: { maxSize: number }) => {
  const formattedMaxSize = formatNumber(maxSize);
  return `Location should be no larger than ${formattedMaxSize} bp`;
};

export default useValidatedLocation;
