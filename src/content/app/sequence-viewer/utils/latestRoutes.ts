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

import * as urlFor from 'src/shared/helpers/urlHelper';

import type { CommittedItem } from 'src/content/app/species-selector/types/committedItem';

/**
 * Remembers the last genome viewed and the last focused URL for each genome.
 * This state is used for navigation between genomes in the sequence viewer
 * (i.e. on click on a species lozenge). It doesn't need to be reactive,
 * and thus doesn't need to be stored in redux.
 */

export type LatestRoutesMap = {
  latestGenomeId: string | null;
  genomeUrls: Partial<Record<string, string>>;
};

export const latestRoutesMap: LatestRoutesMap = {
  latestGenomeId: null,
  genomeUrls: {}
};

export const getSavedOrDefaultSequenceViewerUrl = (genome: CommittedItem) =>
  latestRoutesMap.genomeUrls[genome.genome_id] ??
  urlFor.sequenceViewer({
    genomeId: genome.genome_tag ?? genome.genome_id
  });
