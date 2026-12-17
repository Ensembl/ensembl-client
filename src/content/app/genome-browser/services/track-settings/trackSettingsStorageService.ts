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

import IndexedDB from 'src/services/indexeddb-service';
import {
  buildDefaultRegularTrack,
  TrackType
} from 'src/content/app/genome-browser/state/track-settings/trackSettingsConstants';

import {
  GB_TRACK_SETTINGS_STORE_NAME,
  trackSettingFieldsMap
} from './trackSettingsStorageConstants';

import type { TrackSettings } from 'src/content/app/genome-browser/state/track-settings/trackSettingsSlice';

// the combination of genome id and track id will be used as a composite key
export type StoredTrack = {
  genomeId: string;
  trackId: string;
  trackType: string;
  configuredCategoryId?: string;
  settings: Record<string, unknown>;
  createdAt: number; // timestamp, in milliseconds
  updatedAt: number; // timestamp, in milliseconds
};

// accepts an array of settings for multiple tracks of a single genome; saves all of them in one go
export const saveTrackSettingsForGenome = async (
  genomeId: string,
  trackSettings: TrackSettings[]
) => {
  const storageData = trackSettings.map((track) =>
    buildTrackForStorage(genomeId, track)
  );

  try {
    const database = await IndexedDB.getDB();

    const transaction = database.transaction(
      GB_TRACK_SETTINGS_STORE_NAME,
      'readwrite'
    );
    const databaseWritePromises = storageData.map((track) => {
      return transaction.store.add(track);
    });
    await Promise.all(databaseWritePromises);
    await transaction.done;
  } catch {
    // exit quietly
  }
};

// accepts settings for a single track
export const saveTrackSettings = async (
  genomeId: string,
  trackSettings: TrackSettings
) => {
  try {
    const preparedTrackData = buildTrackForStorage(genomeId, trackSettings);
    const database = await IndexedDB.getDB();

    await database.put(GB_TRACK_SETTINGS_STORE_NAME, preparedTrackData);
  } catch {
    // exit quietly
  }
};

export const getTrackSettingsForGenome = async (genomeId: string) => {
  try {
    const database = await IndexedDB.getDB();
    const retrievedTracks: StoredTrack[] = await database.getAllFromIndex(
      GB_TRACK_SETTINGS_STORE_NAME,
      'genomeId',
      genomeId
    );
    return retrievedTracks.map(cleanUpStoredTrack);
  } catch {
    return [];
  }
};

// retrieve a single track whose genome id and track id is known
export const getTrackSettings = async (genomeId: string, trackId: string) => {
  try {
    const database = await IndexedDB.getDB();
    const retrievedTrack: Awaited<StoredTrack | undefined> = await database.get(
      GB_TRACK_SETTINGS_STORE_NAME,
      [genomeId, trackId]
    );
    if (!retrievedTrack) {
      return null;
    }
    return cleanUpStoredTrack(retrievedTrack);
  } catch {
    return null;
  }
};

// update settings for a single track
export const updateTrackSettings = async (
  genomeId: string,
  trackSettings: TrackSettings,
  changes: Record<string, boolean> = trackSettings.settings
) => {
  try {
    const database = await IndexedDB.getDB();
    const transaction = database.transaction(
      GB_TRACK_SETTINGS_STORE_NAME,
      'readwrite'
    );
    const tracks = transaction.store;
    const write = tracks
      .get([genomeId, trackSettings.id])
      .then((stored: StoredTrack | undefined) => {
        const record = stored
          ? cleanUpStoredTrack(stored)
          : buildTrackForStorage(genomeId, trackSettings);
        record.settings = { ...record.settings, ...changes };
        record.updatedAt = Date.now();
        return tracks.put(record);
      });
    await Promise.all([write, transaction.done]);
  } catch {
    // exit quietly
  }
};

export const saveConfiguredTracks = async ({
  genomeId,
  categoryId,
  trackIds
}: {
  genomeId: string;
  categoryId: string;
  trackIds: string[];
}) => {
  const selectedIds = new Set(trackIds);
  const database = await IndexedDB.getDB();
  const transaction = database.transaction(
    GB_TRACK_SETTINGS_STORE_NAME,
    'readwrite'
  );
  const tracks = transaction.store;
  // A failed request can reject the transaction while awaiting another request.
  const done = transaction.done;
  void done.catch(() => {});

  try {
    const storedTracks: StoredTrack[] = await tracks
      .index('genomeId')
      .getAll(genomeId);
    const savedById = new Map(
      storedTracks.map((track) => [track.trackId, track])
    );
    const previousIds = storedTracks
      .filter((track) => track.configuredCategoryId === categoryId)
      .map((track) => track.trackId);
    const changedIds = new Set([...previousIds, ...selectedIds]);
    const updatedTracks = await Promise.all(
      [...changedIds].map(async (trackId) => {
        const saved = savedById.get(trackId);
        const track = buildDefaultRegularTrack(trackId);
        const name = saved?.settings.name;
        if (typeof name === 'boolean') {
          track.settings.name = name;
        }
        track.settings.isVisible = selectedIds.has(trackId);
        if (track.settings.isVisible) {
          track.configuredCategoryId = categoryId;
        }
        const record = buildTrackForStorage(genomeId, track);
        record.createdAt = saved?.createdAt ?? record.createdAt;
        await tracks.put(record);
        return [trackId, track] as const;
      })
    );
    await done;
    return Object.fromEntries(updatedTracks);
  } catch (error) {
    try {
      transaction.abort();
    } catch {
      // A failed IndexedDB request may already have aborted the transaction.
    }
    await done.catch(() => {});
    throw error;
  }
};

// delete settings of a single track
export const deleteTrackSettings = async (
  genomeId: string,
  trackId: string
) => {
  try {
    const database = await IndexedDB.getDB();
    await database.delete(GB_TRACK_SETTINGS_STORE_NAME, [genomeId, trackId]);
  } catch {
    // exit quietly
  }
};

// delete settings of all tracks of a genome (useful when a species gets deleted)
export const deleteTrackSettingsForGenome = async (genomeId: string) => {
  try {
    const database = await IndexedDB.getDB();
    const transaction = database.transaction(
      GB_TRACK_SETTINGS_STORE_NAME,
      'readwrite'
    );
    const tracks = transaction.store;
    const deleteTracks = tracks
      .index('genomeId')
      .getAllKeys(genomeId)
      .then((keys) => Promise.all(keys.map((key) => tracks.delete(key))));
    await Promise.all([deleteTracks, transaction.done]);
  } catch {
    // exit quietly
  }
};

const buildTrackForStorage = (
  genomeId: string,
  trackSettings: TrackSettings
): StoredTrack => ({
  genomeId,
  trackId: trackSettings.id,
  trackType: trackSettings.trackType,
  ...(trackSettings.trackType === TrackType.REGULAR &&
    trackSettings.configuredCategoryId && {
      configuredCategoryId: trackSettings.configuredCategoryId
    }),
  settings: trackSettings.settings,
  createdAt: Date.now(),
  updatedAt: Date.now()
});

// filter out from saved track settings whataver outdated rubbish may have accumulated there over time
const cleanUpStoredTrack = (track: StoredTrack) => {
  const { trackType } = track;
  const relevantSettings = trackSettingFieldsMap.get(trackType);
  if (!relevantSettings) {
    // ¯\_(ツ)_/¯ can't check
    return track;
  }
  const verifiedSettingsEntries = Object.entries(track.settings).filter(
    ([key]) => {
      return relevantSettings.has(key);
    }
  );
  track.settings = Object.fromEntries(verifiedSettingsEntries);
  return track;
};
