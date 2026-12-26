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

import { render } from '@testing-library/react';
import random from 'lodash/random';

import * as textHelpers from 'src/shared/helpers/textHelpers';
import { formatNumber } from 'src/shared/helpers/formatters/numberFormatter';

import * as constants from './chromosomeNavigatorConstants';

import {
  ChromosomeNavigator,
  ChromosomeNavigatorProps
} from './ChromosomeNavigator';

// using hard-coded values to simplify calculations
const minimalProps = {
  containerWidth: 1000, // let's assume we have 1000-pixels-wide container
  length: 1000000, // and a chromosome 1 million nucleotides long
  viewportStart: 2000,
  viewportEnd: 20000,
  focusRegion: null,
  centromere: null
};

const scalingFactor = minimalProps.containerWidth / minimalProps.length;

describe('Chromosome Navigator', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    const mockMeasure: any = () => ({ width: 40 });
    vi.spyOn(textHelpers, 'measureText').mockImplementation(mockMeasure);
  });

  describe('basic rendering', () => {
    it('renders without focusRegion or centromere', () => {
      const { container } = render(<ChromosomeNavigator {...minimalProps} />);
      expect(container.querySelector('svg')).toBeTruthy();
      expect(container.querySelector('.viewport')).toBeTruthy();
      expect(container.querySelectorAll('.viewportBorder').length).toBe(2);
      expect(container.querySelector('.focusPointer')).toBeFalsy(); // no focus pointer
      expect(container.querySelector('.centromere')).toBeFalsy(); // no centromere region
    });

    it('renders focus pointer', () => {
      const focusStart = random(minimalProps.length / 2);
      const focusEnd = random(focusStart, minimalProps.length - 1);
      const { container } = render(
        <ChromosomeNavigator
          {...minimalProps}
          focusRegion={{ start: focusStart, end: focusEnd }}
        />
      );

      expect(container.querySelector('svg')).toBeTruthy();
      expect(container.querySelector('.viewport')).toBeTruthy();
      expect(container.querySelectorAll('.viewportBorder').length).toBe(2);
      expect(
        container.querySelectorAll('.focusPointer').length
      ).toBeGreaterThanOrEqual(1);
    });

    it('renders centromere region', () => {
      const centromereStart = random(minimalProps.length / 2);
      const centromereEnd = centromereStart + random(10000);
      const { container } = render(
        <ChromosomeNavigator
          {...minimalProps}
          centromere={{ start: centromereStart, end: centromereEnd }}
        />
      );

      expect(container.querySelector('svg')).toBeTruthy();
      expect(container.querySelector('.viewport')).toBeTruthy();
      expect(container.querySelector('.centromere')).toBeTruthy();
    });
  });

  describe('viewport position', () => {
    const getRenderedViewport = (props: ChromosomeNavigatorProps) => {
      const { container } = render(<ChromosomeNavigator {...props} />);
      const [openingBracket, closingBracket]: NodeListOf<SVGPolylineElement> =
        container.querySelectorAll('.viewportBorder');
      const viewportAreas = Array.from(
        container.querySelectorAll('.viewport'),
        (area) => ({
          x: area.getAttribute('x'),
          width: parseInt(area.getAttribute('width') ?? '', 10)
        })
      );
      return { openingBracket, closingBracket, viewportAreas };
    };

    const getBracketX = (bracket: SVGPolylineElement) => {
      /*
        A bracket is shaped like so: [ or like so: ]
        To check the x-coordinate of the bracket, we want to check
        the x-coordinate of the vertical bar of [
        which is the second tuple of coordinates in the points prop
      */
      const bracketX = (bracket.getAttribute('points') as string)
        .split(' ')[1]
        .split(',')[0];
      return parseInt(bracketX, 10);
    };

    describe('in the middle of chromosome', () => {
      it('is positioned correctly', () => {
        const { openingBracket, closingBracket, viewportAreas } =
          getRenderedViewport(minimalProps);
        const expectedStartX =
          (minimalProps.containerWidth / minimalProps.length) *
          minimalProps.viewportStart;
        const expectedEndX =
          (minimalProps.containerWidth / minimalProps.length) *
          minimalProps.viewportEnd;

        expect(viewportAreas.map(({ x }) => x)).toEqual([`${expectedStartX}`]);
        const expectedWidth = expectedEndX - expectedStartX;
        expect(
          Math.abs(viewportAreas[0].width - expectedWidth)
        ).toBeLessThanOrEqual(1);
        expect(getBracketX(openingBracket)).toBe(expectedStartX);
        expect(getBracketX(closingBracket)).toBe(expectedEndX);
      });

      it('does not allow overlapping of brackets for small viewports', () => {
        const smallDistance = Math.floor(
          (2 * constants.VIEWPORT_BRACKET_BAR_WIDTH) / scalingFactor
        );
        const randomDistance = random(smallDistance);
        const viewportStart = 20000;
        const viewportEnd = viewportStart + randomDistance;

        const props = { ...minimalProps, viewportStart, viewportEnd };
        const { openingBracket, closingBracket } = getRenderedViewport(props);

        // we expect the viewport’s start to be defined by props.viewportStart,
        // and the viewport’s end to be two bracket widths to the right of viewport start
        const expectedStartX = scalingFactor * props.viewportStart;
        const expectedEndX =
          expectedStartX + 2 * constants.VIEWPORT_BRACKET_BAR_WIDTH;
        expect(getBracketX(openingBracket)).toBe(expectedStartX);
        expect(getBracketX(closingBracket)).toBe(expectedEndX);
      });

      it('draws two viewport areas if start position is greater than end position', () => {
        // this emulates what we may encounter in circular chromosomes,
        // when user pans past the nominal end position of the chromosome,
        // and sees the end of the chromosome on the left side of canvas,
        // continuing into the start of the chromosome on the right side of canvas
        const chromosomeMidpoint = minimalProps.length / 2;
        const props = {
          ...minimalProps,
          viewportStart: random(chromosomeMidpoint, minimalProps.length),
          viewportEnd: random(chromosomeMidpoint)
        };
        const { viewportAreas } = getRenderedViewport(props);
        const expectedWidths = [
          Math.round(props.viewportEnd * scalingFactor),
          Math.round((props.length - props.viewportStart) * scalingFactor)
        ];

        expect(viewportAreas.map(({ x }) => x)).toEqual([
          '0',
          `${Math.round(props.viewportStart * scalingFactor)}`
        ]);
        viewportAreas.forEach(({ width }, index) => {
          expect(Math.abs(width - expectedWidths[index])).toBeLessThanOrEqual(
            1
          );
        });
      });
    });

    describe('in the end of the chromosome', () => {
      it('does not allow overlapping of brackets for small viewports', () => {
        const smallDistance = Math.floor(
          (2 * constants.VIEWPORT_BRACKET_BAR_WIDTH) / scalingFactor
        );
        const randomDistance = random(smallDistance);
        const viewportEnd = minimalProps.length;
        const viewportStart = viewportEnd - randomDistance;

        const props = { ...minimalProps, viewportStart, viewportEnd };
        const { openingBracket, closingBracket } = getRenderedViewport(props);

        // we expect the viewport’s end to be in the end of the chromosome,
        // and the viewport’s start to be two bracket widths to the left of viewport end
        const expectedEndX = scalingFactor * props.length;
        const expectedStartX =
          expectedEndX - 2 * constants.VIEWPORT_BRACKET_BAR_WIDTH;
        expect(getBracketX(openingBracket)).toBe(expectedStartX);
        expect(getBracketX(closingBracket)).toBe(expectedEndX);
      });
    });
  });

  describe('pointer position', () => {
    const getRenderedPointerPositions = (props: ChromosomeNavigatorProps) => {
      const { container } = render(<ChromosomeNavigator {...props} />);
      return Array.from(
        container.querySelectorAll('.focusPointer'),
        (pointer) => {
          const transform = pointer.getAttribute('transform');
          const x = transform?.match(/translate\((-?\d+)\)/)?.[1];
          return parseInt(x ?? '', 10);
        }
      );
    };

    it('displays two pointers when there is enough available space between them', () => {
      const chromosomeMidpoint = minimalProps.length / 2;
      const bufferZone = constants.POINTER_ARROWHEAD_WIDTH / scalingFactor + 1;
      const focusRegionStart = random(chromosomeMidpoint - bufferZone);
      const focusRegionEnd = random(
        chromosomeMidpoint + bufferZone,
        minimalProps.length
      );
      const props = {
        ...minimalProps,
        focusRegion: {
          start: focusRegionStart,
          end: focusRegionEnd
        }
      };
      const pointerPositions = getRenderedPointerPositions(props);
      const expectedFirstPointerX = Math.round(
        focusRegionStart * scalingFactor - constants.POINTER_ARROWHEAD_WIDTH / 2
      );
      const expectedSecondPointerX = Math.round(
        focusRegionEnd * scalingFactor - constants.POINTER_ARROWHEAD_WIDTH / 2
      );

      expect(pointerPositions).toHaveLength(2);
      // The rendered positions can differ by one pixel due to rounding.
      expect(
        Math.abs(pointerPositions[0] - expectedFirstPointerX)
      ).toBeLessThanOrEqual(1);
      expect(
        Math.abs(pointerPositions[1] - expectedSecondPointerX)
      ).toBeLessThanOrEqual(1);
    });

    it('displays a single pointer when there is not enough space for two', () => {
      const chromosomeMidpoint = minimalProps.length / 2;
      const focusArea = Math.round(
        0.9 * (constants.POINTER_ARROWHEAD_WIDTH / scalingFactor)
      );
      const focusRegionStart = chromosomeMidpoint;
      const focusRegionEnd = random(
        chromosomeMidpoint,
        chromosomeMidpoint + focusArea
      );
      const props = {
        ...minimalProps,
        focusRegion: {
          start: focusRegionStart,
          end: focusRegionEnd
        }
      };
      const pointerPositions = getRenderedPointerPositions(props);
      const expectedPointerX = Math.round(
        focusRegionStart * scalingFactor +
          (focusRegionEnd * scalingFactor - focusRegionStart * scalingFactor) /
            2 -
          constants.POINTER_ARROWHEAD_WIDTH / 2
      );

      expect(pointerPositions).toHaveLength(1);
      expect(
        Math.abs(pointerPositions[0] - expectedPointerX)
      ).toBeLessThanOrEqual(1);
    });
  });

  describe('labels', () => {
    const getRenderedLabels = (props: ChromosomeNavigatorProps) => {
      const { container } = render(<ChromosomeNavigator {...props} />);
      return Array.from(container.querySelectorAll('.label'), (label) => ({
        x: label.getAttribute('x'),
        text: label.textContent
      }));
    };

    const props = {
      ...minimalProps,
      focusRegion: {
        start: 30000,
        end: 60000
      }
    };

    it('displays two labels when there is enough space for them', () => {
      const mockLabelWidth = 10;
      const mockMeasure: any = () => ({ width: mockLabelWidth });
      vi.spyOn(textHelpers, 'measureText').mockImplementation(mockMeasure);

      const labels = getRenderedLabels(props);
      const expectedLabel1X =
        props.focusRegion.start * scalingFactor - mockLabelWidth / 2;
      const expectedLabel1Text = formatNumber(props.focusRegion.start);
      const expectedLabel2X =
        props.focusRegion.end * scalingFactor - mockLabelWidth / 2;
      const expectedLabel2Text = formatNumber(props.focusRegion.end);
      expect(labels).toEqual([
        { x: `${expectedLabel1X}`, text: expectedLabel1Text },
        { x: `${expectedLabel2X}`, text: expectedLabel2Text }
      ]);
    });

    it('displays a single label combining two positions when there is not enough space for two', () => {
      const mockLabelWidth = 40;
      const mockMeasure: any = () => ({ width: mockLabelWidth });
      vi.spyOn(textHelpers, 'measureText').mockImplementation(mockMeasure);
      const labels = getRenderedLabels(props);

      const midpointBetweenPointers =
        props.focusRegion.start * scalingFactor +
        (props.focusRegion.end * scalingFactor -
          props.focusRegion.start * scalingFactor) /
          2;
      const expectedLabelX = midpointBetweenPointers - mockLabelWidth / 2;
      const expectedLabelText =
        formatNumber(props.focusRegion.start) +
        '-' +
        formatNumber(props.focusRegion.end);
      expect(labels).toEqual([
        { x: `${expectedLabelX}`, text: expectedLabelText }
      ]);
    });

    it('shows a single value when start and end position are the same', () => {
      const mockLabelWidth = 40;
      const mockMeasure: any = () => ({ width: mockLabelWidth });
      vi.spyOn(textHelpers, 'measureText').mockImplementation(mockMeasure);

      const focusPosition = 20000;
      const props = {
        ...minimalProps,
        focusRegion: {
          start: focusPosition,
          end: focusPosition
        }
      };
      const labels = getRenderedLabels(props);

      const expectedLabelX = focusPosition * scalingFactor - mockLabelWidth / 2;
      const expectedLabelText = formatNumber(props.focusRegion.start);
      expect(labels).toEqual([
        { x: `${expectedLabelX}`, text: expectedLabelText }
      ]);
    });
  });
});
