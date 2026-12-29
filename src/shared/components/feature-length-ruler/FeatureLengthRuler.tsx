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

/*
This component is a ruler for displaying alongside visualisation of a nucleic acid

It follows the following rules for displaying labelled and unlabelled ticks
1. The ruler starts at 1 and ends at the length of the feature.
  Both the start and the end positions of the ruler are labelled.
2. Apart from the start and the end positions, there should be at least one label, but no greater than 5 labels
3. There may also be some unlabelled ticks. The total number of ticks (both labelled and unlabelled)
  between the start and the end positions should not be greater than 10.
4. Last tick cannot be labelled if it is at a less than 10% distance from the end of the ruler
5. Ticks can be either:
  a) multiple of the same power of 10 as the length of the feature, or
  b) half of this power of 10
*/

import { useEffect, useEffectEvent, useMemo } from 'react';
import { scaleLinear, type ScaleLinear } from 'd3';

import { getTicks } from './featureLengthRulerHelper';

import { formatNumber } from 'src/shared/helpers/formatters/numberFormatter';

import styles from './FeatureLengthRuler.module.css';

type Ticks = {
  ticks: number[];
  labelledTicks: number[];
};

export type TicksAndScale = Ticks & {
  scale: ScaleLinear<number, number>;
};

type Props = {
  length: number; // number of biological building blocks (e.g. nucleotides) in the feature
  width: number; // number of pixels allotted to the axis on the screen
  rulerLabel?: string; // optional label showing what the ruler is measuring; will be displayed at the start of the ruler if present
  rulerLabelOffset?: number; // in ch units (roughly, one character width) — how much space to put between the ruler label and the first tick label, defaults to 2 ch
  onTicksCalculated?: (payload: TicksAndScale) => void; // way to pass the ticks to the parent if it is interested in them
  standalone?: boolean; // wrap the component in an svg element if true
};

const FeatureLengthRuler = (props: Props) => {
  const { length, width } = props;
  const ticksAndScale = useMemo(() => {
    const scale = scaleLinear().domain([1, length]).rangeRound([0, width]);
    return { ...getTicks(scale), scale };
  }, [length, width]);
  const { scale, ticks, labelledTicks } = ticksAndScale;

  const notifyTicks = useEffectEvent((payload: TicksAndScale) => {
    props.onTicksCalculated?.(payload);
  });

  useEffect(() => {
    notifyTicks(ticksAndScale);
  }, [ticksAndScale]);

  const renderedAxis = (
    <g>
      <rect
        className={styles.axis}
        x={0}
        y={0}
        width={props.width}
        height={1}
      />
      <g>
        <rect className={styles.tick} width={1} height={6} />
        <text className={styles.label} x={0} y={20} textAnchor="end">
          {props.rulerLabel && (
            <tspan
              className={styles.rulerName}
              x={`-${props.rulerLabelOffset ?? 2}ch`}
            >
              {props.rulerLabel}
            </tspan>
          )}
          <tspan x={0}>1</tspan>
        </text>
      </g>
      {ticks.map((tick) => (
        <g key={tick} transform={`translate(${scale(tick)})`}>
          <rect className={styles.tick} width={1} height={6} />
          {labelledTicks.includes(tick) && (
            <text className={styles.label} x={0} y={20} textAnchor="middle">
              {formatNumber(tick)}
            </text>
          )}
        </g>
      ))}
      <text
        className={styles.label}
        x={0}
        y={20}
        textAnchor="start"
        transform={`translate(${scale(props.length)})`}
      >
        {formatNumber(props.length)}
      </text>
    </g>
  );

  return props.standalone ? (
    <svg className={styles.containerSvg} width={props.width} height={30}>
      {renderedAxis}
    </svg>
  ) : (
    renderedAxis
  );
};

export default FeatureLengthRuler;
