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

import { render, act, fireEvent } from '@testing-library/react';

import { useShowTooltip } from '../useShowTooltip';

import { TOOLTIP_TIMEOUT } from 'src/shared/components/tooltip/tooltip-constants';

const TestComponent = () => {
  const { elementRef, onClick, onTooltipCloseSignal, shouldShowTooltip } =
    useShowTooltip<HTMLDivElement>();

  return (
    <>
      <div className="test-element" ref={elementRef} onClick={onClick}>
        Element with tooltip
        {shouldShowTooltip && (
          <span data-test-id="tooltip">
            I am not a tooltip really, but just imagine that I am.
          </span>
        )}
      </div>
      <button type="button" onClick={onTooltipCloseSignal}>
        Close tooltip
      </button>
    </>
  );
};

describe('useShowTooltip', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.resetAllMocks();
    vi.useRealTimers();
  });

  describe('useShowTooltip with on click', () => {
    it('toggles the tooltip', () => {
      const { container, queryByTestId } = render(<TestComponent />);
      const testElement = container.querySelector(
        '.test-element'
      ) as HTMLElement;

      fireEvent.click(testElement);
      expect(queryByTestId('tooltip')).toBeTruthy();

      fireEvent.click(testElement);
      expect(queryByTestId('tooltip')).toBeFalsy();
    });

    it('takes precedence over hover', () => {
      const { container, queryByTestId } = render(<TestComponent />);
      const testElement = container.querySelector(
        '.test-element'
      ) as HTMLElement;

      fireEvent.mouseEnter(testElement);
      expect(queryByTestId('tooltip')).toBeFalsy();

      fireEvent.click(testElement);
      expect(queryByTestId('tooltip')).toBeTruthy();
    });

    it('does not hide the tooltip on mouseleave', () => {
      const { container, queryByTestId } = render(<TestComponent />);
      const testElement = container.querySelector(
        '.test-element'
      ) as HTMLElement;

      fireEvent.click(testElement);
      expect(queryByTestId('tooltip')).toBeTruthy();

      fireEvent.mouseLeave(testElement);
      expect(queryByTestId('tooltip')).toBeTruthy();
    });
  });

  describe('useShowTooltip with on hover', () => {
    it('shows the tooltip after a delay', () => {
      const { container, queryByTestId } = render(<TestComponent />);
      const testElement = container.querySelector(
        '.test-element'
      ) as HTMLElement;

      fireEvent.mouseEnter(testElement);
      expect(queryByTestId('tooltip')).toBeFalsy();

      act(() => {
        vi.advanceTimersByTime(TOOLTIP_TIMEOUT);
      });

      expect(queryByTestId('tooltip')).toBeTruthy();
    });

    it('hides the tooltip on mouseleave', () => {
      const { container, queryByTestId } = render(<TestComponent />);
      const testElement = container.querySelector(
        '.test-element'
      ) as HTMLElement;

      fireEvent.mouseEnter(testElement);

      act(() => {
        vi.advanceTimersByTime(TOOLTIP_TIMEOUT);
      });
      expect(queryByTestId('tooltip')).toBeTruthy();

      fireEvent.mouseLeave(testElement);
      expect(queryByTestId('tooltip')).toBeFalsy();
    });
  });

  describe('onTooltipCloseSignal', () => {
    it('allows the tooltip to tell the hook to hide it', () => {
      const { container, getByRole, queryByTestId } = render(<TestComponent />);

      const testElement = container.querySelector(
        '.test-element'
      ) as HTMLElement;

      fireEvent.click(testElement);
      expect(queryByTestId('tooltip')).toBeTruthy();

      fireEvent.click(getByRole('button', { name: 'Close tooltip' }));

      act(() => {
        vi.advanceTimersByTime(0);
      });

      expect(queryByTestId('tooltip')).toBeFalsy();
    });
  });
});
