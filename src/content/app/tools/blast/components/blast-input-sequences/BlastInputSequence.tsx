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
  useState,
  useEffect,
  useEffectEvent,
  useRef,
  useContext,
  type ChangeEvent,
  type ClipboardEvent,
  type FocusEvent
} from 'react';
import classNames from 'classnames';

import BlastFormContext from 'src/content/app/tools/blast/views/blast-form/BlastFormContext';

import { toFasta } from 'src/shared/helpers/formatters/fastaFormatter';
import { isValidSequence } from 'src/content/app/tools/blast/utils/sequenceValidators';

import Textarea from 'src/shared/components/textarea/Textarea';
import {
  Upload,
  useFileDrop,
  type FileTransformedToString
} from 'src/shared/components/upload';
import DeleteButton from 'src/shared/components/delete-button/DeleteButton';
import AlertButton from 'src/shared/components/alert-button/AlertButton';

import type { ParsedInputSequence } from 'src/content/app/tools/blast/types/blastSequence';
import type { SequenceType } from 'src/content/app/tools/blast/types/blastSettings';

import styles from './BlastInputSequence.module.css';

type Props = {
  index?: number; // 0...n if there are many input elements
  sequence?: ParsedInputSequence;
  sequenceType: SequenceType;
  title?: string;
  onCommitted: (input: string, index: number | null) => void;
  onInput?: (input: string, index: number | null) => void;
  onRemoveSequence?: (index: number | null) => void;
};

const errorTooltipDescription =
  'Please check the uploaded sequences are either all nucleotide or all protein, remove any invalid characters and ensure all sequences are over 5 bases long.';

const BlastInputSequence = (props: Props) => {
  const {
    index = null,
    onCommitted,
    sequence = { value: '' },
    sequenceType,
    title
  } = props;
  const committedInput = toFasta(sequence);
  const [draft, setDraft] = useState<string | null>(null);
  const [previousCommittedInput, setPreviousCommittedInput] =
    useState(committedInput);
  if (previousCommittedInput !== committedInput) {
    setPreviousCommittedInput(committedInput);
    setDraft(null);
  }
  const input = draft ?? committedInput;
  const [isFocused, setIsFocused] = useState(false);
  const deleteButtonRef = useRef<HTMLButtonElement | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const blastFormContext = useContext(BlastFormContext);

  const isInputValid = input
    ? checkSequenceValidity(input, sequenceType)
    : true; // treat empty input as valid

  const reportValidity = useEffectEvent(
    (index: number | null, isValid: boolean) => {
      blastFormContext?.updateSequenceValidityFlags(index, isValid);
    }
  );

  useEffect(() => {
    reportValidity(index, isInputValid);
  }, [index, isInputValid]);

  const onFileDrop = ({ content }: FileTransformedToString) => {
    if (content) {
      onCommitted(content, index);
    }
  };

  const { ref: dropZoneRef, isDraggedOver: isFileOver } = useFileDrop({
    onUpload: onFileDrop,
    transformTo: 'text'
  });

  const onChange = (event: ChangeEvent<HTMLTextAreaElement>) => {
    const { value } = event.currentTarget;
    setDraft(value);
    props.onInput?.(value, index);
  };

  const onPaste = (event: ClipboardEvent<HTMLTextAreaElement>) => {
    if (!input) {
      const pasted = event.clipboardData.getData('text');
      onCommitted(pasted, index);
    } else {
      // the user is modifying their input by pasting something inside of it;
      // we can't just commit only what's been pasted;
      // we have to read the whole input back from the textarea
      setTimeout(() => {
        const input = textareaRef.current?.value as string;
        onCommitted(input, index);
        setDraft(null);
      }, 0);
    }
  };

  const onFocus = () => {
    setIsFocused(true);
  };

  const onBlur = (event: FocusEvent) => {
    const { relatedTarget } = event;
    setIsFocused(false);

    if (relatedTarget !== deleteButtonRef.current) {
      onCommitted(input, index);
      // A commit may normalize or split the draft and leave this sequence unchanged.
      setDraft(null);
    }
  };

  const onClear = () => {
    if (!props.sequence) {
      // clear textarea if its content has not yet been sent to the parent
      setDraft('');
    }
    props.onRemoveSequence?.(index);
    props.onInput?.('', index);
  };

  const inputBoxClassnames = classNames(styles.inputSequenceBox, {
    [styles.inputSequenceBoxFileOver]: isFileOver
  });

  const textareaClasses = classNames(styles.textarea, {
    [styles.textareaInvalid]: !isInputValid
  });

  return (
    <div className={inputBoxClassnames} ref={dropZoneRef}>
      <div className={styles.header}>
        <div>
          {title}
          {!isInputValid && (
            <AlertButton
              className={styles.alertButton}
              tooltipContent={errorTooltipDescription}
            />
          )}
        </div>
        <span className={styles.deleteButtonWrapper}>
          <DeleteButton ref={deleteButtonRef} onClick={onClear} />
        </span>
      </div>
      <div className={styles.body}>
        <Textarea
          ref={textareaRef}
          value={input}
          className={textareaClasses}
          placeholder="Paste plain text or FASTA sequence of at least 5 characters"
          onChange={onChange}
          onPaste={onPaste}
          onFocus={onFocus}
          onBlur={onBlur}
          resizable={false}
        />
        {!input && !isFocused && (
          <Upload transformTo="text" onUpload={onFileDrop} />
        )}
      </div>
    </div>
  );
};

export const checkSequenceValidity = (
  sequence: string,
  sequenceType: SequenceType
) => {
  // cleanup the sequence entered into the input box before validating it
  sequence = sequence.replace(/>.*/, '').replaceAll(/\s/g, '');
  return isValidSequence(sequence, sequenceType);
};

export default BlastInputSequence;
