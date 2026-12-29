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
  use,
  useCallback,
  useId,
  type ReactNode,
  type MouseEvent
} from 'react';
import classNames from 'classnames';

import { AutosuggestContext } from './context/AutosuggestContext';

import styles from './AutosuggestSearchField.module.css';

type Props = {
  children: ReactNode;
  data: unknown;
  className?: string;
};

const Suggestion = (props: Props) => {
  const id = useId();
  const context = use(AutosuggestContext);

  if (!context) {
    throw new Error('This component requires AutosuggestContext');
  }

  const {
    state: { activeSuggestionId },
    unsetActiveSuggestion
  } = context;
  const isActive = id === activeSuggestionId;
  const attachActiveOption = useCallback(
    () => () => unsetActiveSuggestion(id),
    [id, unsetActiveSuggestion]
  );

  const handleClick = (event: MouseEvent<HTMLDivElement>) => {
    event.preventDefault();
    event.stopPropagation();
    const element = event.currentTarget;
    const newEvent = new Event('autosuggest-suggestion-click', {
      bubbles: true
    });
    element.dispatchEvent(newEvent);
  };

  const componentClasses = classNames(
    styles.suggestion,
    { [styles.suggestionActive]: isActive },
    props.className
  );

  const dataString = JSON.stringify(props.data);
  return (
    <div
      id={id}
      data-type="suggestion"
      data-search={dataString}
      role="option"
      aria-selected={isActive}
      className={componentClasses}
      ref={isActive ? attachActiveOption : undefined}
      onClick={handleClick}
    >
      {props.children}
    </div>
  );
};

export default Suggestion;
