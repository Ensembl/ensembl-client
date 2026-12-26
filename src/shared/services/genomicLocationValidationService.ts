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

import config from 'config';
import apiService from 'src/services/api-service';

export type LocationValidationCommonFields = {
  error_code: string | null;
  error_message: string | null;
  is_valid: boolean;
};

export type ValueValidationResult = LocationValidationCommonFields & {
  value: string | number;
};

export type RegionValidationResult = LocationValidationCommonFields & {
  region_name: string;
};

export type LocationValidationResponse = Partial<{
  end: ValueValidationResult;
  location: string | null; // location being null means that it failed validation
  region: RegionValidationResult;
  start: ValueValidationResult;
}>;

export const validateGenomicLocation = async (params: {
  location: string;
  genomeId: string;
}) => {
  const { location, genomeId } = params;
  const url = `${config.metadataApiBaseUrl}/validate_location?genome_id=${genomeId}&location=${location}`;

  let response: LocationValidationResponse;

  try {
    response = await apiService.fetch(url);
  } catch (error) {
    if (
      error &&
      typeof error === 'object' &&
      'status' in error &&
      error.status === 400
    ) {
      // the server failed to parse user's input
      response = { region_id: null } as unknown as LocationValidationResponse; // lying to typescript
    } else {
      throw error;
    }
  }

  if (response.location === null) {
    // the backend service thinks that the submitted location is invalid
    throw response;
  }

  return response;
};
