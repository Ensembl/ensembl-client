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
  Fragment,
  useEffect,
  useId,
  useRef,
  useState,
  type KeyboardEvent
} from 'react';
import Checkbox from 'src/shared/components/checkbox/Checkbox';
import Tooltip from 'src/shared/components/tooltip/Tooltip';
import styles from './TranscriptomicConfiguration.module.css';

export default function ConfigurationOption({
  label,
  count,
  details,
  metadata,
  runAccessions,
  checked,
  disabled,
  onChange
}: {
  label: string;
  count?: number;
  details?: string;
  metadata?: Record<string, string | null>;
  runAccessions?: string[];
  checked: boolean;
  disabled: boolean;
  onChange: (checked: boolean) => void;
}) {
  const countId = useId();
  const detailsId = useId();
  const tooltipId = useId();
  const [tooltipAnchor, setTooltipAnchor] = useState<HTMLLabelElement | null>(
    null
  );
  const tooltipRef = useRef<HTMLDivElement>(null);
  const closeTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const pointerInside = useRef(false);
  const keyboardFocus = useRef(false);
  const fields = Object.entries(metadata ?? {}).filter(([, value]) =>
    value?.trim()
  );
  const hasTooltip = fields.length > 0 || !!runAccessions?.length;
  const describedBy = [
    details && detailsId,
    count !== undefined && countId,
    tooltipAnchor && tooltipId
  ]
    .filter(Boolean)
    .join(' ');

  useEffect(() => {
    if (!tooltipAnchor) return;

    const onEscape = (event: globalThis.KeyboardEvent) => {
      if (event.key === 'Escape') {
        pointerInside.current = false;
        setTooltipAnchor(null);
      }
    };
    document.addEventListener('keydown', onEscape);
    return () => {
      clearTimeout(closeTimer.current);
      document.removeEventListener('keydown', onEscape);
    };
  }, [tooltipAnchor]);

  const holdTooltip = () => {
    pointerInside.current = true;
    clearTimeout(closeTimer.current);
  };

  const closeTooltipAfterLeaving = () => {
    if (!tooltipAnchor || pointerInside.current || keyboardFocus.current)
      return;
    clearTimeout(closeTimer.current);
    closeTimer.current = setTimeout(() => setTooltipAnchor(null), 250);
  };

  const onMouseLeave = () => {
    pointerInside.current = false;
    closeTooltipAfterLeaving();
  };

  const scrollTooltip = (event: KeyboardEvent<HTMLLabelElement>) => {
    const tooltip = tooltipRef.current;
    if (!tooltip || tooltip.scrollHeight <= tooltip.clientHeight) return;

    const offsets: Record<string, number> = {
      ArrowUp: -24,
      ArrowDown: 24,
      PageUp: -tooltip.clientHeight,
      PageDown: tooltip.clientHeight
    };
    const offset = offsets[event.key];
    if (offset === undefined) return;

    event.preventDefault();
    event.stopPropagation();
    tooltip.scrollBy(0, offset);
  };

  return (
    <>
      <label
        className={styles.option}
        onMouseEnter={(event) => {
          if (!hasTooltip) return;
          holdTooltip();
          setTooltipAnchor(event.currentTarget);
        }}
        onMouseLeave={onMouseLeave}
        onFocus={(event) => {
          if (!hasTooltip || !event.target.matches(':focus-visible')) return;
          keyboardFocus.current = true;
          clearTimeout(closeTimer.current);
          setTooltipAnchor(event.currentTarget);
        }}
        onBlur={() => {
          keyboardFocus.current = false;
          closeTooltipAfterLeaving();
        }}
        onKeyDown={scrollTooltip}
      >
        <span>
          {label}
          {details && (
            <span id={detailsId} className={styles.optionDetails}>
              {details}
            </span>
          )}
        </span>
        {count !== undefined && (
          <span id={countId} className={styles.count}>
            {count}
          </span>
        )}
        <Checkbox
          aria-label={label}
          aria-describedby={describedBy || undefined}
          checked={checked}
          disabled={disabled}
          onChange={(event) => onChange(event.target.checked)}
        />
      </label>
      <Tooltip anchor={hasTooltip ? tooltipAnchor : null} autoAdjust={true}>
        <div
          id={tooltipId}
          ref={tooltipRef}
          role="tooltip"
          className={styles.optionTooltip}
          onMouseEnter={holdTooltip}
          onMouseLeave={onMouseLeave}
        >
          <dl>
            {fields.map(([key, value]) => (
              <Fragment key={key}>
                <dt>{key}</dt>
                <dd>{value}</dd>
              </Fragment>
            ))}
            {!!runAccessions?.length && (
              <>
                <dt className={styles.tooltipRuns}>Contributing runs</dt>
                <dd className={styles.tooltipRuns}>
                  {runAccessions.join(', ')}
                </dd>
              </>
            )}
          </dl>
        </div>
      </Tooltip>
    </>
  );
}
