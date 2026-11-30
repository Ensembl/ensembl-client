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

import { useState, useCallback } from 'react';
import { useNavigate } from 'react-router';

import * as urlFor from 'src/shared/helpers/urlHelper';

import { formatNumber } from 'src/shared/helpers/formatters/numberFormatter';
import { MAX_VIEWABLE_LOCATION_SIZE } from 'src/content/app/sequence-viewer/constants/sequence-viewer-location-constants';

import {
  getGenomicLocationFromString,
  type GenomicLocation
} from 'src/shared/helpers/genomicLocationHelpers';
import { buildFocusIdForUrl } from 'src/shared/helpers/focusObjectHelpers';
import { validateGenomicLocation } from 'src/content/app/genome-browser/helpers/browserHelper';

import type { FeatureSearchAppName } from 'src/shared/helpers/featureSearchHelpers';

const useLocationInput = () => {
  const navigate = useNavigate();
  const [isValidating, setIsValidating] = useState(false);
  const [validationError, setValidationError] = useState<string | null>(null);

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
      locationString = locationString.replace(/[.,]/g, '');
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
        // FIXME: import the limit as constant
        const formattedMaxLocationSize = formatNumber(
          MAX_VIEWABLE_LOCATION_SIZE
        );
        setValidationError(
          `Location must be less than ${formattedMaxLocationSize}} bp`
        );
        return { isLocation: true, isValidLocation: false };
      }

      setIsValidating(true);

      // 1) Validate that this is a valid location
      const validationResult = await validateGenomicLocation({
        location: locationString,
        genomeId
      });

      setIsValidating(false);

      if (!validationResult.location) {
        setValidationError('Invalid location');
        return { isLocation: true, isValidLocation: false };
      }

      const locationUrlParam = buildFocusIdForUrl({
        type: 'location',
        objectId: locationString
      });

      if (app === 'sequenceViewer') {
        const sequenceViewerUrl = urlFor.sequenceViewer({
          genomeId: genomeIdForUrl,
          focusObject: locationUrlParam
        });
        navigate(sequenceViewerUrl);
      }

      return { isLocation: true, isValidLocation: true };
    },
    [navigate]
  );

  return {
    isValidating,
    validationError,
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
