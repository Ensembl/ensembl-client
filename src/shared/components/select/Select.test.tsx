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

import { faker } from '@faker-js/faker';
import times from 'lodash/times';
import random from 'lodash/random';
import find from 'lodash/find';
import get from 'lodash/get';
import { act, fireEvent, render } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import Select from './Select';
import SelectOptionsPanel from './SelectOptionsPanel';

const createOption = (isSelected = false) => ({
  value: faker.string.uuid(),
  label: faker.lorem.words(5),
  isSelected
});

const createOptionGroup = (number = 5) => {
  const options = times(number, () => createOption());
  return {
    options
  };
};

const onSelect = vi.fn();

describe('<Select />', () => {
  describe('basic functionality', () => {
    const defaultProps = {
      optionGroups: [createOptionGroup()],
      onSelect
    };

    it('is closed by default', () => {
      const { container } = render(<Select {...defaultProps} />);
      expect(container.querySelector('.selectControl')).toBeTruthy();
      expect(container.querySelector('.optionsPanel')).toBeFalsy();
    });

    it('opens options panel on click', async () => {
      const { container } = render(<Select {...defaultProps} />);

      // open the select dropdown
      const selectControl = container.querySelector('.selectControl');
      await userEvent.click(selectControl as HTMLElement);

      // the element visible during closed state is still there
      expect(container.querySelector('.selectControlInvisible')).toBeTruthy();
      // also, the option panel opens
      expect(container.querySelector('.optionsPanel')).toBeTruthy();
    });

    it('uses the current options and callback when selecting with the keyboard', async () => {
      const initialOptions = [createOption()];
      const updatedOptions = [...initialOptions, createOption()];
      const initialOnSelect = vi.fn();
      const updatedOnSelect = vi.fn();
      const { container, rerender } = render(
        <Select options={initialOptions} onSelect={initialOnSelect} />
      );
      await userEvent.click(
        container.querySelector('.selectControl') as HTMLElement
      );

      await userEvent.keyboard('{ArrowDown}');
      rerender(<Select options={updatedOptions} onSelect={updatedOnSelect} />);
      await userEvent.keyboard('{ArrowDown}');
      expect(container.querySelector('.optionHighlighted')?.textContent).toBe(
        updatedOptions[1].label
      );

      await userEvent.keyboard('{ArrowUp}');
      expect(container.querySelector('.optionHighlighted')?.textContent).toBe(
        updatedOptions[0].label
      );

      await userEvent.keyboard('{ArrowDown}{Enter}');
      expect(updatedOnSelect).toHaveBeenCalledExactlyOnceWith(
        updatedOptions[1].value
      );
      expect(initialOnSelect).not.toHaveBeenCalled();
      expect(container.querySelector('.optionsPanel')).toBeNull();
    });
  });

  describe('when passed a list of options', () => {
    const defaultProps = {
      options: times(5, () => createOption()),
      onSelect
    };

    it('shows the list of options', async () => {
      const { container } = render(<Select {...defaultProps} />);

      // open the select dropdown
      const selectControl = container.querySelector('.selectControl');
      await userEvent.click(selectControl as HTMLElement);

      const optionGroups = container.querySelectorAll('ul');
      const options = container.querySelectorAll('li');

      expect(optionGroups.length).toBe(1);
      expect(options.length).toBe(defaultProps.options.length);
    });
  });

  describe('when passed a list of option groups', () => {
    const defaultProps = {
      optionGroups: times(3, () => createOptionGroup()),
      onSelect
    };

    it('shows the list of groups of options', async () => {
      const { container } = render(<Select {...defaultProps} />);

      // open the select dropdown
      const selectControl = container.querySelector('.selectControl');
      await userEvent.click(selectControl as HTMLElement);

      const optionGroups = container.querySelectorAll('ul');
      const options = container.querySelectorAll('li');

      const expectedOptionsNumber = defaultProps.optionGroups.reduce(
        (sum, group) => {
          return sum + group.options.length;
        },
        0
      );

      expect(optionGroups.length).toBe(defaultProps.optionGroups.length);
      expect(options.length).toBe(expectedOptionsNumber);
    });
  });

  describe('clicking on an option', () => {
    const defaultProps = {
      options: times(5, () => createOption()),
      onSelect
    };

    it('calls onSelect and passes it the option value', async () => {
      const { container } = render(<Select {...defaultProps} />);

      // open the select dropdown
      const selectControl = container.querySelector('.selectControl');
      await userEvent.click(selectControl as HTMLElement);

      // choose a random option
      const options = container.querySelectorAll('li');
      const optionIndex = random(options.length - 1);
      const option = options[optionIndex];
      const optionText = option.textContent;

      await userEvent.click(option);

      const expectedValue = get(
        find(defaultProps.options, ({ label }) => label === optionText),
        'value'
      );

      expect(onSelect).toHaveBeenCalledWith(expectedValue);
    });
  });
});

describe('<SelectOptionsPanel />', () => {
  const panelProps = {
    optionGroups: [createOptionGroup()],
    header: 'Select',
    onSelect: vi.fn()
  };

  it('ignores clicks inside and uses the latest close callback for clicks outside', () => {
    vi.useFakeTimers();
    try {
      const initialOnClose = vi.fn();
      const updatedOnClose = vi.fn();
      const { getByText, rerender } = render(
        <SelectOptionsPanel {...panelProps} onClose={initialOnClose} />
      );
      act(() => vi.runOnlyPendingTimers());
      rerender(<SelectOptionsPanel {...panelProps} onClose={updatedOnClose} />);

      fireEvent.click(getByText('Select'));
      expect(updatedOnClose).not.toHaveBeenCalled();
      fireEvent.click(document.body);
      expect(updatedOnClose).toHaveBeenCalledOnce();
      expect(initialOnClose).not.toHaveBeenCalled();
    } finally {
      vi.useRealTimers();
    }
  });

  it('cancels outside-click registration if closed before the timer fires', () => {
    vi.useFakeTimers();
    const addListener = vi.spyOn(document, 'addEventListener');
    try {
      const { unmount } = render(
        <SelectOptionsPanel {...panelProps} onClose={vi.fn()} />
      );
      unmount();
      addListener.mockClear();

      act(() => vi.runOnlyPendingTimers());
      expect(addListener).not.toHaveBeenCalledWith(
        'click',
        expect.any(Function)
      );
    } finally {
      addListener.mockRestore();
      vi.useRealTimers();
    }
  });
});
