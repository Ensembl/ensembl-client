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

import { useState, useCallback, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router';

import * as urlFor from 'src/shared/helpers/urlHelper';

import { formatNumber } from 'src/shared/helpers/formatters/numberFormatter';
import { MAX_VIEWABLE_LOCATION_SIZE } from 'src/content/app/sequence-viewer/constants/sequence-viewer-location-constants';

import {
  getGenomicLocationFromString,
  cleanupLocationInput,
  type GenomicLocation
} from 'src/shared/helpers/genomicLocationHelpers';
import { buildFocusIdForUrl } from 'src/shared/helpers/focusObjectHelpers';
import { validateGenomicLocation } from 'src/content/app/genome-browser/helpers/browserHelper';

import type { FeatureSearchAppName } from 'src/shared/helpers/featureSearchHelpers';

const useLocationInput = () => {
  const navigate = useNavigate();
  const [isValidating, setIsValidating] = useState(false);
  const [validationError, setValidationError] = useState<string | null>(null);

  const abortControllerRef = useRef<AbortController | null>(null);

  useEffect(() => {
    // To prevent a slow response from causing a navigation after component is unmounted
    return () => abortControllerRef.current?.abort();
  }, []);

  const handleLocationInput = useCallback(
    async ({
      genomeId,
      genomeIdForUrl,
      locationString,
      app
    }: {
      genomeId: string;
      genomeIdForUrl: string;
      locationString: string;
      app: FeatureSearchAppName;
    }) => {
      locationString = cleanupLocationInput(locationString);
      setValidationError(null);
      let genomicLocation: GenomicLocation;

      try {
        genomicLocation = getGenomicLocationFromString(locationString);
      } catch {
        return {
          isLocation: false
        };
      }

      if (
        !isAppropriateLocation({
          genomicLocation,
          app
        })
      ) {
        const formattedMaxLocationSize = formatNumber(
          MAX_VIEWABLE_LOCATION_SIZE
        );
        setValidationError(
          `Location must be less than ${formattedMaxLocationSize} bp`
        );
        return { isLocation: true, isValidLocation: false };
      }

      setIsValidating(true);
      const abortController = new AbortController();
      abortControllerRef.current = abortController;

      try {
        const validationResult = await validateGenomicLocation({
          location: locationString,
          genomeId
        });

        if (abortController.signal.aborted) {
          return { isLocation: true };
        }

        setIsValidating(false);

        if (!validationResult.location) {
          setValidationError('Invalid location');
          return { isLocation: true, isValidLocation: false };
        }

        const locationUrlParam = buildFocusIdForUrl({
          type: 'location',
          objectId: validationResult.location
        });

        if (app === 'sequenceViewer') {
          const sequenceViewerUrl = urlFor.sequenceViewer({
            genomeId: genomeIdForUrl,
            focusObject: locationUrlParam
          });
          navigate(sequenceViewerUrl);
        }

        return { isLocation: true, isValidLocation: true };
      } catch {
        if (abortController.signal.aborted) {
          return { isLocation: true };
        }
        setIsValidating(false);
        setValidationError('There was an error validating the location');
        return { isLocation: true, isValidLocation: false };
      }
    },
    [navigate]
  );

  const clearValidationError = useCallback(() => {
    if (validationError) {
      setValidationError(null);
    }
  }, [validationError]);

  return {
    isValidating,
    validationError,
    clearValidationError,
    handleLocationInput
  };
};

const isAppropriateLocation = ({
  genomicLocation,
  app
}: {
  genomicLocation: GenomicLocation;
  app: FeatureSearchAppName;
}) => {
  const { start, end } = genomicLocation;
  if (app === 'sequenceViewer') {
    const locationLength = end - start + 1;
    return locationLength <= MAX_VIEWABLE_LOCATION_SIZE;
  }

  return true;
};

export default useLocationInput;
