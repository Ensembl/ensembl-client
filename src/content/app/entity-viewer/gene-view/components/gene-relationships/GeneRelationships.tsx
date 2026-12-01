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

import { Panel, PanelHead, PanelBody } from 'src/shared/components/panel/Panel';
import GeneHomology from 'src/content/app/entity-viewer/gene-view/components/gene-homology/GeneHomology';

import stickyStyles from 'src/content/app/entity-viewer/gene-view/hooks/stickyGenePanel.module.css';

import styles from './GeneRelationships.module.css';

const GeneRelationships = () => {
  return (
    <Panel className={styles.panel}>
      <PanelHead
        className={`${styles.panelHead} ${stickyStyles.sticky} ${stickyStyles.sectionHeading}`}
      >
        <span className={styles.selectedTabName}>Homology</span>
      </PanelHead>
      <PanelBody className={styles.panelBody}>
        <GeneHomology />
      </PanelBody>
    </Panel>
  );
};

export default GeneRelationships;
