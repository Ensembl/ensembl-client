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

import { useId, type InputEvent, type SubmitEvent } from 'react';

import { PrimaryButton } from 'src/shared/components/button/Button';
import ShadedInput from 'src/shared/components/input/ShadedInput';

type SidebarSearchFormProps = {
  query: string;
  label: string;
  helpText: string;
  placeholder?: string;
  isPending?: boolean;
  error?: string;
  onInput: (query: string) => void;
  onSubmit: (query: string) => void;
};

import styles from './SidebarSearch.module.css';

const SidebarSearchForm = ({
  query,
  label,
  placeholder,
  helpText,
  isPending,
  error,
  onInput: inputHandlerFromProps,
  onSubmit: submitHandlerFromProps
}: SidebarSearchFormProps) => {
  const inputId = useId();
  const trimmedQuery = query.trim();

  const onInput = (event: InputEvent<HTMLInputElement>) => {
    const query = event.currentTarget.value;
    inputHandlerFromProps(query);
  };

  const onSubmit = (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (trimmedQuery && !isPending) {
      submitHandlerFromProps(trimmedQuery);
    }
  };

  return (
    <form
      className={styles.searchFormSidebar}
      aria-busy={isPending}
      onSubmit={onSubmit}
    >
      <label htmlFor={inputId}>{label}</label>
      <ShadedInput
        id={inputId}
        value={query}
        onInput={onInput}
        placeholder={placeholder}
        help={helpText}
        aria-invalid={error ? true : undefined}
        type="search"
        size="small"
        autoFocus={true}
        autoComplete="off"
      />
      {error && (
        <p className={styles.inputError} role="alert">
          {error}
        </p>
      )}
      <PrimaryButton
        type="submit"
        className={styles.submitSidebar}
        disabled={!trimmedQuery || isPending}
      >
        Go
      </PrimaryButton>
    </form>
  );
};

export default SidebarSearchForm;
