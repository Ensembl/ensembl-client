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

import { useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router';

import { useAppSelector } from 'src/store';

import * as urlFor from 'src/shared/helpers/urlHelper';

import { getEnabledCommittedSpecies } from 'src/content/app/species-selector/state/species-selector-general-slice/speciesSelectorGeneralSelectors';
import {
  getSavedOrDefaultSequenceViewerUrl,
  latestRoutesMap
} from 'src/content/app/sequence-viewer/utils/latestRoutes';
import {
  clearPendingActiveGenomeRemoval,
  getPendingActiveGenomeRemoval
} from 'src/content/app/sequence-viewer/utils/pendingActiveGenomeRemoval';

import useSequenceViewerIds from './useSequenceViewerIds';

const useSequenceViewerRouting = () => {
  const { genomeIdInUrl, isValidating, genomeId, focusObjectIdInUrl } =
    useSequenceViewerIds();
  const allSelectedGenomes = useAppSelector(getEnabledCommittedSpecies);
  const navigate = useNavigate();
  const { pathname, search } = useLocation();

  useEffect(() => {
    if (isValidating) {
      return;
    }

    const removal = getPendingActiveGenomeRemoval();
    if (removal) {
      const isEnabledAgain = allSelectedGenomes.some(
        (genome) => genome.genome_id === removal.genomeId
      );
      if (genomeId === removal.genomeId && !isEnabledAgain) {
        const nextGenome =
          removal.candidateGenomeIds
            .map((id) =>
              allSelectedGenomes.find((genome) => genome.genome_id === id)
            )
            .find((genome) => genome !== undefined) ?? allSelectedGenomes[0];
        const destination = nextGenome
          ? getSavedOrDefaultSequenceViewerUrl(nextGenome)
          : urlFor.sequenceViewer();
        navigate(destination, { replace: true });
        return;
      }

      // Keep the removal until the destination has resolved.
      if (isEnabledAgain || genomeId || !genomeIdInUrl) {
        clearPendingActiveGenomeRemoval();
      }
    }

    if (!genomeIdInUrl) {
      const genome =
        allSelectedGenomes.find(
          (genome) => genome.genome_id === latestRoutesMap.latestGenomeId
        ) ?? allSelectedGenomes[0];
      if (genome) {
        navigate(getSavedOrDefaultSequenceViewerUrl(genome));
      }
      return;
    }

    if (!genomeId) {
      return;
    }

    latestRoutesMap.latestGenomeId = genomeId;
    if (focusObjectIdInUrl) {
      latestRoutesMap.genomeUrls[genomeId] = pathname + search;
    } else {
      const savedUrl = latestRoutesMap.genomeUrls[genomeId];
      if (savedUrl) {
        navigate(savedUrl);
      }
    }
  }, [
    allSelectedGenomes,
    focusObjectIdInUrl,
    genomeId,
    genomeIdInUrl,
    isValidating,
    navigate,
    pathname,
    search
  ]);
};

export default useSequenceViewerRouting;
