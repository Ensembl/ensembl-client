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

import { useCallback, useEffect, useRef, type ReactNode } from 'react';
import { useNavigate, useSearchParams } from 'react-router';

import { useAppSelector } from 'src/store';

import {
  getSortRule,
  isValidPerPageParam,
  DEFAULT_NUM_RESULTS_PER_PAGE
} from 'src/content/app/species-selector/helpers/genomeSearchHelpers';

import { getCommittedSpecies } from 'src/content/app/species-selector/state/species-selector-general-slice/speciesSelectorGeneralSelectors';

import {
  usePopularSpeciesQuery,
  useGenomesBySpeciesTaxonomyIdQuery,
  getSpeciesSearchLastPageNumber
} from 'src/content/app/species-selector/state/species-selector-api-slice/speciesSelectorApiSlice';

import useSelectableGenomesTable from 'src/content/app/species-selector/components/selectable-genomes-table/useSelectableGenomesTable';

import SpeciesSearchResultsTable from 'src/content/app/species-selector/components/species-search-results-table/SpeciesSearchResultsTable';
import { PrimaryButton } from 'src/shared/components/button/Button';
import { CircleLoader } from 'src/shared/components/loader';
import { CloseButtonWithLabel } from 'src/shared/components/close-button/CloseButton';
import InfoPill from 'src/shared/components/info-pill/InfoPill';
import PaginationWithPerPage from 'src/shared/components/pagination/PaginationWithPerPage';
import Pagination from 'src/shared/components/pagination/Pagination';
import GenomesDownloadButton from 'src/content/app/species-selector/components/genomes-download-button/GenomesDownloadButton';

import type { SpeciesSearchMatch } from 'src/content/app/species-selector/types/speciesSearchMatch';
import type { SortOrderWithNone } from 'src/shared/types/sort-order';

import styles from './GenomeSelectorBySpeciesTaxonomyId.module.css';

type Props = {
  speciesTaxonomyId: string | number;
  onSpeciesAdd: (genomes: SpeciesSearchMatch[]) => void;
};

const GenomeSelectorBySpeciesTaxonomyId = (props: Props) => {
  const { speciesTaxonomyId } = props;
  const committedSpecies = useAppSelector(getCommittedSpecies);
  const [searchParams, setSearchParams] = useSearchParams();
  const pageNumber = parseInt(searchParams.get('page') ?? '1');
  const perPageParam = searchParams.get('per_page');
  const sortBy = searchParams.get('sort_by');
  const sortOrder = searchParams.get('order');
  const { currentData: popularSpeciesData } = usePopularSpeciesQuery();

  const perPage =
    perPageParam && isValidPerPageParam(perPageParam)
      ? parseInt(perPageParam)
      : DEFAULT_NUM_RESULTS_PER_PAGE;

  const { data, isLoading, isError } = useGenomesBySpeciesTaxonomyIdQuery({
    speciesTaxonomyId,
    page: pageNumber,
    perPage,
    sortBy,
    sortOrder
  });

  const tableRef = useRef<HTMLDivElement>(null);
  const resultsRef = useRef<HTMLDivElement>(null);
  const hasResults = Boolean(data);

  useEffect(() => {
    if (tableRef.current) {
      tableRef.current.scrollTop = 0;
    }
    if (resultsRef.current?.parentElement) {
      resultsRef.current.parentElement.scrollTop = 0;
    }
  }, [pageNumber, perPage]);

  useEffect(() => {
    const main = resultsRef.current;
    const scrollContainer = main?.parentElement;
    const toolbar = main?.querySelector('section');
    const table = tableRef.current?.querySelector('table');
    const heading = table?.querySelector('thead');
    if (
      !hasResults ||
      !main ||
      !scrollContainer ||
      !toolbar ||
      !table ||
      !heading
    ) {
      return;
    }

    const updateHeading = () => {
      const tableRect = table.getBoundingClientRect();
      const offset = Math.max(
        0,
        Math.min(
          toolbar.getBoundingClientRect().bottom - tableRect.top,
          tableRect.height - heading.getBoundingClientRect().height
        )
      );
      main.style.setProperty('--species-table-header-offset', `${offset}px`);
    };
    const observer = new ResizeObserver(updateHeading);
    observer.observe(toolbar);
    observer.observe(table);
    observer.observe(scrollContainer);
    scrollContainer.addEventListener('scroll', updateHeading, {
      passive: true
    });
    updateHeading();
    return () => {
      observer.disconnect();
      scrollContainer.removeEventListener('scroll', updateHeading);
    };
  }, [hasResults]);

  const { genomes, stagedGenomes, onTableExpandToggle, onGenomeStageToggle } =
    useSelectableGenomesTable({
      genomes: data?.matches ?? [],
      selectedGenomes: committedSpecies
    });

  const onResultsPageChange = (page: number) => {
    const newPageParam = new URLSearchParams(searchParams);
    newPageParam.set('page', `${page}`);
    setSearchParams(newPageParam, { replace: true });
  };

  const speciesImageUrl = popularSpeciesData?.popular_species.find(
    (species) => species.species_taxonomy_id === speciesTaxonomyId
  )?.image;

  const onSortRuleChange = useCallback(
    (sortBy: string, sortOrder: SortOrderWithNone) => {
      const newSearchParams = new URLSearchParams(searchParams);
      if (sortOrder === 'none') {
        newSearchParams.delete('sort_by');
        newSearchParams.delete('order');
      } else {
        newSearchParams.set('sort_by', sortBy);
        newSearchParams.set('order', sortOrder);
      }
      setSearchParams(newSearchParams, { replace: true });
    },
    [searchParams, setSearchParams]
  );

  const onResultsPerPageChange = (perPage: number) => {
    const newSearchParams = new URLSearchParams(searchParams);
    newSearchParams.set('per_page', `${perPage}`);
    newSearchParams.set('page', `1`);
    setSearchParams(newSearchParams, { replace: true });
  };

  const sortRule = getSortRule(sortBy, sortOrder);

  return (
    <div className={styles.main} ref={resultsRef}>
      {isLoading && <CircleLoader className={styles.loader} />}
      {data && (
        <>
          <TopSection
            {...props}
            genomes={genomes}
            totalGenomesCount={data.meta.total_hits}
            stagedGenomes={stagedGenomes}
            speciesImageUrl={speciesImageUrl}
          >
            <div className={styles.paginationControls}>
              <PaginationWithPerPage
                currentPageNumber={pageNumber}
                lastPageNumber={getSpeciesSearchLastPageNumber({
                  data,
                  perPage: perPage
                })}
                onPageChange={onResultsPageChange}
                perPageValue={perPage}
                onPerPageChange={onResultsPerPageChange}
              />
              <GenomesDownloadButton
                searchParam={{
                  name: 'species_taxonomy_id',
                  value: `${speciesTaxonomyId}`
                }}
                className={styles.downloadButton}
              />
            </div>
          </TopSection>
          <div className={styles.tableSection} ref={tableRef}>
            <SpeciesSearchResultsTable
              readable
              results={genomes}
              sortRule={sortRule}
              onTableExpandToggle={onTableExpandToggle}
              onSpeciesSelectToggle={onGenomeStageToggle}
              onSortRuleChange={onSortRuleChange}
            />
          </div>
          <nav
            className={styles.bottomPagination}
            aria-label="Results pagination"
          >
            <Pagination
              currentPageNumber={pageNumber}
              lastPageNumber={getSpeciesSearchLastPageNumber({ data, perPage })}
              onChange={onResultsPageChange}
            />
          </nav>
        </>
      )}
      {isError && <div>An unexpected error has occurred</div>}
    </div>
  );
};

type TopSectionProps = Props & {
  children: ReactNode;
  genomes: ReturnType<typeof useSelectableGenomesTable>['genomes'];
  totalGenomesCount: number;
  stagedGenomes: ReturnType<typeof useSelectableGenomesTable>['stagedGenomes'];
  speciesImageUrl: string | undefined;
};

const TopSection = (props: TopSectionProps) => {
  const { genomes, stagedGenomes, speciesImageUrl, totalGenomesCount } = props;
  const navigate = useNavigate();
  const onSpeciesAdd = () => {
    props.onSpeciesAdd(stagedGenomes);
  };

  const onClose = () => {
    navigate(-1);
  };

  const selectedGenomesCount = genomes.filter(
    (genome) => genome.isSelected
  ).length;

  return (
    <section className={styles.top}>
      {speciesImageUrl && (
        <span className={styles.speciesImage}>
          <img src={speciesImageUrl} />
        </span>
      )}
      <span className={styles.genomesCount}>
        <InfoPill>
          {selectedGenomesCount} / {totalGenomesCount}
        </InfoPill>
        assemblies selected
      </span>
      <PrimaryButton
        disabled={stagedGenomes.length === 0}
        onClick={onSpeciesAdd}
      >
        Add
      </PrimaryButton>
      <CloseButtonWithLabel onClick={onClose} />
      {props.children}
    </section>
  );
};

export default GenomeSelectorBySpeciesTaxonomyId;
