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

import { useId, type SubmitEventHandler } from 'react';

import ShadedInput from 'src/shared/components/input/ShadedInput';
import { SecondaryButton } from 'src/shared/components/button/Button';

import type { SequenceViewerSearchState } from './useSequenceViewerSearch';

import styles from './SequenceViewerSearch.module.css';

type Props = {
  state: SequenceViewerSearchState;
  onSubmit: (input: string) => void;
  onInput: () => void;
  initialValue?: string;
};

const inputLabel = 'Location, gene ID or transcript ID';

const SequenceViewerSearchForm = ({
  state,
  onSubmit,
  onInput,
  initialValue
}: Props) => {
  const feedbackId = useId();
  const isValidating = state.status === 'validating-location';
  const errorMessage =
    state.status === 'location-over-limit' ? state.message : null;

  const handleSubmit: SubmitEventHandler<HTMLFormElement> = (event) => {
    event.preventDefault();
    const input = new FormData(event.currentTarget).get('search');
    if (typeof input === 'string') {
      onSubmit(input);
    }
  };

  return (
    <form onSubmit={handleSubmit}>
      <div className={styles.searchFormRow}>
        <ShadedInput
          name="search"
          autoComplete="off"
          className={styles.searchField}
          aria-label={inputLabel}
          aria-invalid={errorMessage ? true : undefined}
          aria-describedby={errorMessage ? feedbackId : undefined}
          placeholder={inputLabel}
          defaultValue={initialValue}
          onInput={onInput}
          autoFocus
          size="large"
        />
        <SecondaryButton type="submit">Find</SecondaryButton>
      </div>
      <div id={feedbackId} role="status">
        {isValidating && (
          <div className={styles.feedback}>Checking location…</div>
        )}
        {errorMessage && <div className={styles.error}>{errorMessage}</div>}
      </div>
    </form>
  );
};

export default SequenceViewerSearchForm;
