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

import { useCallback, useState } from 'react';
import { interpolateLab, quantize } from 'd3';

import useHover from 'src/shared/hooks/useHover';
import useRegionActivityTracksContext from 'src/content/app/regulatory-activity-viewer/components/region-activity-section/useRegionActivityTracksContext';

import { getEpigenomeDimensionValues } from 'src/content/app/regulatory-activity-viewer/helpers/epigenome-metadata/epigenomeMetadata';
import { stringifyDimensionValue } from './sortEpigenomes';

import ExternalLink from 'src/shared/components/external-link/ExternalLink';
import Tooltip from 'src/shared/components/tooltip/Tooltip';

import type { LabelledEpigenome } from 'src/content/app/regulatory-activity-viewer/types/epigenome';
import type { EpigenomeMetadataDimensions } from 'src/content/app/regulatory-activity-viewer/types/epigenomeMetadataDimensions';

import styles from './EpigenomeLabels.module.css';

type Props = {
  epigenomes: LabelledEpigenome[];
  displayDimensions: string[];
  sortingDimensions: string[];
  allDimensions: EpigenomeMetadataDimensions;
  className?: string;
};

// colours used as input for generating colour scales
const colors1 = ['#80ccff', '#fcb6b5'];
const colors2 = ['#0399ff', '#b6e1ff'];
const colors3 = ['#024b02', '#cce5cd'];

const EpigenomeLabels = (props: Props) => {
  const { epigenomes, sortingDimensions, displayDimensions, allDimensions } =
    props;
  const { trackPositions } = useRegionActivityTracksContext();

  const epigenomeLabelsData = getEpigenomeLabels({
    epigenomes,
    sortingDimensions
  });
  const labelsById = new Map(
    epigenomes.map((epigenome, index) => [
      epigenome.id,
      { epigenome, data: epigenomeLabelsData[index] }
    ])
  );

  return (
    <div className={styles.container}>
      {trackPositions.map(({ id, height }) => {
        const epigenomeId = id.join(', ');
        const label = labelsById.get(epigenomeId);

        // A selection change can leave positions from the previous set of tracks.
        // Keep the space for those tracks so the remaining labels stay aligned.
        if (!label) {
          return <div key={epigenomeId} style={{ height }} aria-hidden />;
        }

        return (
          <div
            key={epigenomeId}
            className={styles.epigenomeLabel}
            style={{ height }}
          >
            <EpigenomeTextLabel
              epigenome={label.epigenome}
              displayDimensions={displayDimensions}
              allDimensions={allDimensions}
            />
            <EpigenomeColorLabel data={label.data} />
          </div>
        );
      })}
    </div>
  );
};

/**
 * Produces data to render epigenome labels.
 *
 * TODO:
 *  - update function name (getEpigenomeLabelsData)?
 *  - move the function out into its own file?
 */
export const getEpigenomeLabels = ({
  epigenomes,
  sortingDimensions
}: {
  epigenomes: LabelledEpigenome[];
  sortingDimensions: string[];
}) => {
  const labelData = sortingDimensions.map((dimension, index) => {
    const distinctDimensionValues = getDistinctValuesForDimension(
      epigenomes,
      dimension
    );
    const colorScale = getColorScaleForValues(distinctDimensionValues, index);
    const colorMap = createValuesToColorsMap(
      distinctDimensionValues,
      colorScale
    );
    const labelsDataForDimension = buildEpigenomeLabelsDataForDimension({
      epigenomes,
      dimension,
      colorMap
    });
    return labelsDataForDimension;
  });

  // The above array is created by mapping sorting dimensions
  // to label data for each of those dimensions.
  // This means that the length of this array is the same
  // as the length of the array of sorting dimensions.
  // It is much more practical to transform it into an array that is as long
  // as the list of epigenomes instead.

  return epigenomes.map((_, index) =>
    labelData.map((dataPerDimension) => dataPerDimension[index])
  );
};

const EpigenomeTextLabel = ({
  epigenome,
  displayDimensions,
  allDimensions
}: {
  epigenome: LabelledEpigenome;
  displayDimensions: string[];
  allDimensions: EpigenomeMetadataDimensions;
}) => {
  const [hoverRef, isHovered] = useHover<HTMLSpanElement>();
  const [tooltipAnchor, setTooltipAnchor] = useState<HTMLSpanElement | null>(
    null
  );
  const setLabelAnchor = useCallback(
    (element: HTMLSpanElement) => {
      hoverRef.current = element;
      setTooltipAnchor(element);

      return () => {
        hoverRef.current = null;
        setTooltipAnchor(null);
      };
    },
    [hoverRef]
  );

  return (
    <div className={styles.epigenomeTextLabel}>
      <span ref={setLabelAnchor}>
        <ExternalLink to={epigenome.url} className={styles.epigenomeLink}>
          {epigenome.label}
        </ExternalLink>
      </span>

      {isHovered && (
        <Tooltip anchor={tooltipAnchor} autoAdjust={true}>
          <LabelPopupContents
            epigenome={epigenome}
            displayDimensions={displayDimensions}
            allDimensions={allDimensions}
          />
        </Tooltip>
      )}
    </div>
  );
};

const LabelPopupContents = ({
  epigenome,
  displayDimensions,
  allDimensions
}: {
  epigenome: LabelledEpigenome;
  displayDimensions: string[];
  allDimensions: EpigenomeMetadataDimensions;
}) => {
  const lines = displayDimensions
    .map((dimension) => {
      const value = epigenome[dimension];
      if (value !== undefined) {
        return {
          label: allDimensions[dimension].name,
          text: getEpigenomeDimensionValues(value).join(', ')
        };
      }
    })
    .filter((line) => !!line);

  return (
    <div className={styles.labelPopupContent}>
      {lines.map((line) => (
        <p key={line.label}>
          <span className={styles.dimensionName}>{line.label}:</span>
          <span>{line.text}</span>
        </p>
      ))}
    </div>
  );
};

const EpigenomeColorLabel = ({
  data
}: {
  data: ReturnType<typeof getEpigenomeLabels>[number];
}) => {
  const labelHeight = 24; // FIXME: import the constant

  return (
    <div className={styles.epigenomeColorLabel}>
      {data.map((item, index) => (
        <div
          key={index}
          className={styles.coloredBlock}
          style={{
            backgroundColor: item.color,
            height: `${labelHeight}px`,
            margin: '1px 0'
          }}
        />
      ))}
    </div>
  );
};

const buildEpigenomeLabelsDataForDimension = ({
  epigenomes,
  dimension,
  colorMap
}: {
  epigenomes: LabelledEpigenome[];
  dimension: string;
  colorMap: Record<string, string>;
}) => {
  return epigenomes.map((epigenome) => {
    const value = epigenome[dimension];
    const stringifiedValue = stringifyDimensionValue(epigenome, dimension);
    const color = colorMap[stringifiedValue];

    return {
      dimension,
      value,
      stringifiedValue,
      color
    };
  });
};

const getColorScaleForValues = (values: string[], order: number) => {
  const inputColors = [colors1, colors2, colors3][order] as [string, string];

  const interpolator = interpolateLab(...inputColors);
  return quantize(interpolator, values.length);
};

const getDistinctValuesForDimension = (
  epigenomes: LabelledEpigenome[],
  dimension: string
) => {
  const distinctValues = new Set<string>();

  for (const epigenome of epigenomes) {
    const stringifiedValue = stringifyDimensionValue(epigenome, dimension);
    if (!distinctValues.has(stringifiedValue)) {
      distinctValues.add(stringifiedValue);
    }
  }

  return [...distinctValues];
};

// array of epigenome dimension values and array of colors should have the same length
const createValuesToColorsMap = (values: string[], colors: string[]) => {
  const map: Record<string, string> = {};

  values.forEach((value, index) => {
    map[value] = colors[index];
  });

  return map;
};

export default EpigenomeLabels;
