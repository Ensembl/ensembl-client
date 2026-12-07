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

import { latestRoutesMap } from './latestRoutes';

import type { CommittedItem } from 'src/content/app/species-selector/types/committedItem';

type ActiveGenomeRemoval = {
  genomeId: string;
  candidateGenomeIds: string[];
};

// Genome Manager can remove the active genome while Sequence Viewer is unmounted.
let pendingRemoval: ActiveGenomeRemoval | null = null;

export const removeGenomeFromSequenceViewer = (
  genomeId: string,
  committedGenomes: readonly CommittedItem[]
) => {
  delete latestRoutesMap.genomeUrls[genomeId];
  if (latestRoutesMap.latestGenomeId !== genomeId) {
    return;
  }

  latestRoutesMap.latestGenomeId = null;
  const index = committedGenomes.findIndex(
    (genome) => genome.genome_id === genomeId
  );
  if (index === -1) {
    return;
  }

  const candidates = [
    ...committedGenomes.slice(index + 1),
    ...committedGenomes.slice(0, index).reverse()
  ];
  pendingRemoval = {
    genomeId,
    candidateGenomeIds: candidates.map((genome) => genome.genome_id)
  };
};

export const getPendingActiveGenomeRemoval = () => pendingRemoval;

export const clearPendingActiveGenomeRemoval = () => {
  pendingRemoval = null;
};
