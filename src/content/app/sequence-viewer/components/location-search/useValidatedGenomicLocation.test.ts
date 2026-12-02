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

import { act, renderHook } from '@testing-library/react';

import {
  validateGenomicLocation,
  type LocationValidationResponse
} from 'src/content/app/genome-browser/helpers/browserHelper';
import { MAX_VIEWABLE_LOCATION_SIZE } from 'src/content/app/sequence-viewer/constants/sequence-viewer-location-constants';

import useValidatedLocation from './useValidatedGenomicLocation';

vi.mock('src/content/app/genome-browser/helpers/browserHelper', () => ({
  validateGenomicLocation: vi.fn()
}));

const mockValidateGenomicLocation = vi.mocked(validateGenomicLocation);
const genomeId = 'test-genome';
const locationAtLimit = '1:1-5000000';
const locationAboveLimit = '1:1-5000001';

describe('useValidatedLocation', () => {
  beforeEach(() => {
    mockValidateGenomicLocation.mockReset();
  });

  it('accepts a location of exactly max location size', async () => {
    mockValidateGenomicLocation.mockResolvedValueOnce({
      location: locationAtLimit
    });
    const onValidationSuccess = vi.fn();
    const { result } = renderHook(useValidatedLocation);

    await act(() =>
      result.current.validate({
        genomeId,
        locationString: locationAtLimit,
        maxLocationSize: MAX_VIEWABLE_LOCATION_SIZE,
        onValidationSuccess
      })
    );

    expect(result.current.isValid).toBe(true);
    expect(result.current.errorMessage).toBeNull();
    expect(onValidationSuccess).toHaveBeenCalledExactlyOnceWith({
      genomeId,
      locationString: locationAtLimit
    });
  });

  it('reports a size error for a location longer than max location size without invoking the success callback', async () => {
    mockValidateGenomicLocation.mockResolvedValueOnce({
      location: locationAboveLimit
    });
    const onValidationSuccess = vi.fn();
    const { result } = renderHook(useValidatedLocation);

    await act(() =>
      result.current.validate({
        genomeId,
        locationString: locationAboveLimit,
        maxLocationSize: MAX_VIEWABLE_LOCATION_SIZE,
        onValidationSuccess
      })
    );

    expect(result.current.isValid).toBe(false);
    expect(result.current.errorMessage).toBe(
      'Location should be no larger than 5,000,000 bp'
    );
    expect(onValidationSuccess).not.toHaveBeenCalled();
  });

  it('accepts a large location when no size limit is supplied', async () => {
    mockValidateGenomicLocation.mockResolvedValueOnce({
      location: locationAboveLimit
    });
    const onValidationSuccess = vi.fn();
    const { result } = renderHook(useValidatedLocation);

    await act(() =>
      result.current.validate({
        genomeId,
        locationString: locationAboveLimit,
        onValidationSuccess
      })
    );

    expect(result.current.isValid).toBe(true);
    expect(result.current.errorMessage).toBeNull();
    expect(onValidationSuccess).toHaveBeenCalledExactlyOnceWith({
      genomeId,
      locationString: locationAboveLimit
    });
  });

  it('ignores a pending response after reset', async () => {
    const request = Promise.withResolvers<LocationValidationResponse>();
    mockValidateGenomicLocation.mockReturnValueOnce(request.promise);
    const onValidationSuccess = vi.fn();
    const { result } = renderHook(useValidatedLocation);

    act(() => {
      result.current.validate({
        genomeId,
        locationString: locationAtLimit,
        onValidationSuccess
      });
    });
    expect(result.current.isValidating).toBe(true);

    act(() => result.current.reset());
    expect(result.current.isValidating).toBe(false);

    await act(async () => {
      request.resolve({ location: locationAtLimit });
    });

    expect(result.current.parsedLocation).toBeNull();
    expect(result.current.errorMessage).toBeNull();
    expect(onValidationSuccess).not.toHaveBeenCalled();
  });

  it('ignores a pending response after unmount', async () => {
    const request = Promise.withResolvers<LocationValidationResponse>();
    mockValidateGenomicLocation.mockReturnValueOnce(request.promise);
    const onValidationSuccess = vi.fn();
    const { result, unmount } = renderHook(useValidatedLocation);

    act(() => {
      result.current.validate({
        genomeId,
        locationString: locationAtLimit,
        onValidationSuccess
      });
    });
    expect(result.current.isValidating).toBe(true);
    unmount();

    await act(async () => {
      request.resolve({ location: locationAtLimit });
    });

    expect(onValidationSuccess).not.toHaveBeenCalled();
  });

  it.each(['resolves', 'rejects'] as const)(
    'ignores an older request that %s after the same coordinates are resubmitted',
    async (outcome) => {
      const older = Promise.withResolvers<LocationValidationResponse>();
      const newer = Promise.withResolvers<LocationValidationResponse>();
      mockValidateGenomicLocation
        .mockReturnValueOnce(older.promise)
        .mockReturnValueOnce(newer.promise);
      const onOlderSuccess = vi.fn();
      const onNewerSuccess = vi.fn();
      const { result } = renderHook(useValidatedLocation);

      act(() => {
        result.current.validate({
          genomeId,
          locationString: locationAtLimit,
          onValidationSuccess: onOlderSuccess
        });
      });
      act(() => result.current.reset());
      act(() => {
        result.current.validate({
          genomeId,
          locationString: locationAtLimit,
          onValidationSuccess: onNewerSuccess
        });
      });

      await act(async () => {
        if (outcome === 'resolves') {
          older.resolve({ location: locationAtLimit });
        } else {
          older.reject(new Error('Validation failed'));
        }
      });

      expect(result.current.isValidating).toBe(true);
      expect(result.current.errorMessage).toBeNull();
      expect(onOlderSuccess).not.toHaveBeenCalled();
      expect(onNewerSuccess).not.toHaveBeenCalled();

      await act(async () => {
        newer.resolve({ location: locationAtLimit });
      });

      expect(result.current.isValidating).toBe(false);
      expect(onNewerSuccess).toHaveBeenCalledExactlyOnceWith({
        genomeId,
        locationString: locationAtLimit
      });
    }
  );
});
