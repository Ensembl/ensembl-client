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

import { useEffect, useRef } from 'react';
import { Routes, Route, useNavigate } from 'react-router';

import * as urlFor from 'src/shared/helpers/urlHelper';

import { useAppSelector, useAppDispatch } from 'src/store';
import useEntityViewerIds from 'src/content/app/entity-viewer/hooks/useEntityViewerIds';

import { getGenomeById } from 'src/shared/state/genome/genomeSelectors';

import {
  setActiveIds,
  deleteActiveEntityIdAndSave
} from 'src/content/app/entity-viewer/state/general/entityViewerGeneralSlice';
import { initializeSidebar } from 'src/content/app/entity-viewer/state/sidebar/entityViewerSidebarSlice';

import EntityViewerAppBar from './shared/components/entity-viewer-app-bar/EntityViewerAppBar';
import EntityViewerInterstitial from './interstitial/EntityViewerInterstitial';
import MissingGenomeError from 'src/shared/components/error-screen/url-errors/MissingGenomeError';
import MissingFeatureError from 'src/shared/components/error-screen/url-errors/MissingFeatureError';
import EntityViewerForGene from './EntityViewerForGene';
import EntityViewerForTranscript from './EntityViewerForTranscript';
import EntityViewerForVariant from './EntityViewerForVariant';

import styles from './EntityViewer.module.css';

const EntityViewer = () => {
  const {
    activeGenomeId,
    genomeIdInUrl,
    entityIdInUrl,
    parsedEntityId,
    isMissingGenomeId,
    isMalformedEntityId
  } = useEntityViewerIds();
  const genome = useAppSelector((state) =>
    getGenomeById(state, activeGenomeId ?? '')
  );
  const dispatch = useAppDispatch();
  const navigate = useNavigate();

  useEntityViewerRouting();

  useEffect(() => {
    if (activeGenomeId) {
      dispatch(initializeSidebar(activeGenomeId));
    }
  }, [activeGenomeId, dispatch]);

  const openEntityViewerInterstitial = () => {
    dispatch(deleteActiveEntityIdAndSave());
    navigate(urlFor.entityViewer({ genomeId: genomeIdInUrl }));
  };

  const entityType = parsedEntityId?.type ?? 'unknown';

  return (
    <div className={styles.entityViewer}>
      <EntityViewerAppBar />
      {isMissingGenomeId ? (
        <MissingGenomeError genomeId={genomeIdInUrl as string} />
      ) : isMalformedEntityId ? (
        <MissingFeatureError
          featureId={entityIdInUrl as string}
          genome={genome}
          showTopBar={true}
          onContinue={openEntityViewerInterstitial}
        />
      ) : (
        <Routes>
          <Route index element={<EntityViewerInterstitial />} />
          <Route path="/:genomeId" element={<EntityViewerInterstitial />} />
          <Route
            path="/:genomeId/:entityId"
            element={<EntityViewerController entityType={entityType} />}
          />
        </Routes>
      )}
    </div>
  );
};

const EntityViewerController = (props: { entityType: string }) => {
  const { entityType } = props;

  if (entityType === 'gene') {
    return <EntityViewerForGene />;
  } else if (entityType === 'transcript') {
    return <EntityViewerForTranscript />;
  } else if (entityType === 'variant') {
    return <EntityViewerForVariant />;
  } else {
    // this shouldn't happen
    return null;
  }
};

const useEntityViewerRouting = () => {
  const {
    genomeIdInUrl,
    genomeIdForUrl,
    entityIdInUrl,
    entityIdForUrl,
    genomeId,
    entityId,
    activeGenomeId
  } = useEntityViewerIds();
  const previousActiveGenomeId = useRef(activeGenomeId);
  const lastResolvedIds = useRef<{
    genomeId?: string;
    entityId?: string;
  }>({});
  const navigate = useNavigate();
  const dispatch = useAppDispatch();

  // Restore the last genome at the app root or a remembered entity at a genome URL.
  // Example: the url is /feature-explorer; but the user has already viewed a genome in Feature Explorer
  // or the url is /feature-explorer/:genome_id; but the user has already viewed a feature
  const shouldRestoreGenome = !genomeIdInUrl;
  const shouldRestoreEntity = Boolean(entityIdForUrl && !entityIdInUrl);
  const shouldRestoreRoute =
    genomeIdForUrl && (shouldRestoreGenome || shouldRestoreEntity);
  const replacementUrl = shouldRestoreRoute
    ? urlFor.entityViewer({
        genomeId: genomeIdForUrl,
        entityId: entityIdForUrl
      })
    : null;

  useEffect(() => {
    const previousGenomeId = previousActiveGenomeId.current;
    previousActiveGenomeId.current = activeGenomeId;
    const hasActiveGenomeIdChanged = Boolean(
      activeGenomeId && previousGenomeId && activeGenomeId !== previousGenomeId
    );

    if (replacementUrl && (shouldRestoreGenome || !hasActiveGenomeIdChanged)) {
      navigate(replacementUrl, { replace: true });
      return;
    }

    const idsChanged =
      genomeId !== lastResolvedIds.current.genomeId ||
      entityId !== lastResolvedIds.current.entityId;

    if (idsChanged || !activeGenomeId) {
      lastResolvedIds.current = { genomeId, entityId };
      dispatch(setActiveIds({ genomeId, entityId }));
    }
  }, [
    activeGenomeId,
    dispatch,
    entityId,
    genomeId,
    navigate,
    replacementUrl,
    shouldRestoreGenome
  ]);
};

export default EntityViewer;
