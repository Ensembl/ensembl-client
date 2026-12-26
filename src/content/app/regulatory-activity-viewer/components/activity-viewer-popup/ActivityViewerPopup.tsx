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

import { useEffect, useState } from 'react';
import classNames from 'classnames';

import PointerBox, {
  Position
} from 'src/shared/components/pointer-box/PointerBox';
import ActivityViewerPopupContent from './activity-viewer-popup-content/ActivityViewerPopupContent';

import type { PopupMessage } from './activityViewerPopupMessageTypes';

import pointerBoxStyles from 'src/shared/components/pointer-box/PointerBox.module.css';
import toolboxStyles from 'src/shared/components/toolbox/Toolbox.module.css';

/**
 * This component is similar to the "Zmenu" component of the genome browser.
 * An HTML element positions the popup at the click point in the region overview.
 */

type Props = {
  message: PopupMessage;
  onClose: () => void;
  onFocusGene: (geneId: string) => void;
};

const ActivityViewerPopup = ({ message, onClose, onFocusGene }: Props) => {
  const [anchorElement, setAnchorElement] = useState<HTMLSpanElement | null>(
    null
  );

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !event.defaultPrevented) {
        onClose();
      }
    };

    document.addEventListener('keydown', onKeyDown);
    window.addEventListener('resize', onClose);
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('resize', onClose);
    };
  }, [onClose]);

  const pointerBoxClasses = classNames(
    toolboxStyles.toolbox,
    pointerBoxStyles.pointerBoxShadow
  );

  const {
    coordinates: { x, y }
  } = message;

  return (
    <>
      <span
        ref={setAnchorElement}
        aria-hidden
        style={{ position: 'absolute', left: x, top: y }}
      />
      {anchorElement && (
        <PointerBox
          position={Position.RIGHT_BOTTOM}
          autoAdjust
          anchor={anchorElement}
          onOutsideClick={onClose}
          onClose={onClose}
          className={pointerBoxClasses}
        >
          <ActivityViewerPopupContent
            message={message}
            onFocusGene={(geneId) => {
              onFocusGene(geneId);
              onClose();
            }}
          />
        </PointerBox>
      )}
    </>
  );
};

export default ActivityViewerPopup;
