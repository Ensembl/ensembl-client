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

import initializeGenomeBrowser from '@ensembl/ensembl-genome-browser';

import { GenomeBrowserLoader } from './genomeBrowserService';

vi.mock('@ensembl/ensembl-genome-browser', () => ({
  default: vi.fn(),
  GenomeBrowser: vi.fn()
}));

describe('GenomeBrowserLoader', () => {
  it('shares initialization and rejects activation callers if it fails', async () => {
    const error = new Error('Genome browser initialization failed');
    vi.mocked(initializeGenomeBrowser).mockRejectedValueOnce(error);

    const config = {
      backend_url: '/api/browser',
      target_element: document.createElement('div')
    };

    const firstActivation = GenomeBrowserLoader.activateGenomeBrowser(config);
    const secondActivation = GenomeBrowserLoader.activateGenomeBrowser(config);

    await Promise.all([
      expect(firstActivation).rejects.toBe(error),
      expect(secondActivation).rejects.toBe(error)
    ]);
    await expect(
      GenomeBrowserLoader.activateGenomeBrowser(config)
    ).rejects.toBe(error);
    expect(initializeGenomeBrowser).toHaveBeenCalledTimes(1);
  });
});
