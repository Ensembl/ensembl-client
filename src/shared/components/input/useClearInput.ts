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
  useCallback,
  useState,
  useEffect,
  type RefObject,
  type ReactNode
} from 'react';

const clearInputElement = (inputElement: HTMLInputElement) => {
  inputElement.value = '';
  inputElement.dispatchEvent(new Event('input', { bubbles: true }));
  inputElement.dispatchEvent(new Event('change', { bubbles: true })); // FIXME: no point
  inputElement.focus();
};

const useClearInput = ({
  ref,
  inputType,
  help,
  minLength
}: {
  ref: RefObject<HTMLInputElement | null>;
  inputType: string;
  help?: ReactNode;
  minLength?: number;
}) => {
  const [isClearable, setIsClearable] = useState(false);

  const hasHelp = Boolean(help);

  const updateClearability = useCallback(
    (event?: Event) => {
      const inputElement = event
        ? (event.currentTarget as HTMLInputElement)
        : ref.current;
      if (!inputElement) {
        return;
      }

      const { value } = inputElement;
      // Keep showing the help button until the minimum input length is met.
      const shouldPreferHelp = hasHelp && minLength && value.length < minLength;
      setIsClearable(
        inputType === 'search' && !!value.length && !shouldPreferHelp
      );
    },
    [ref, inputType, minLength, hasHelp]
  );

  useEffect(() => {
    const inputElement = ref.current;
    if (!inputElement) {
      return; // shouldn't happen
    }

    updateClearability();
    if (inputType === 'search') {
      inputElement.addEventListener('input', updateClearability);
    }

    return () => inputElement.removeEventListener('input', updateClearability);
  }, [ref, inputType, updateClearability]);

  const clearInput = () => {
    const inputElement = ref.current;
    if (inputElement) {
      clearInputElement(inputElement);
    }
  };

  return {
    canClearInput: isClearable,
    clearInput
  };
};

export default useClearInput;
