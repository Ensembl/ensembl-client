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

import { useContext } from 'react';
import classNames from 'classnames';

import { formatNumber } from 'src/shared/helpers/formatters/numberFormatter';

import { TableContext } from 'src/shared/components/data-table/DataTable';
import TableHeaderCell from './components/table-header-cell/TableHeaderCell';

import type { TableSelectedRowIds } from 'src/shared/components/data-table/dataTableTypes';

import styles from './TableHeader.module.css';

const TableHeader = ({ className }: { className?: string }) => {
  const {
    columns,
    isSelectable,
    data,
    hiddenColumnIds,
    selectableColumnIndex,
    hiddenRowIds
  } = useContext(TableContext) || {
    columns: null,
    data: null,
    selectableColumnIndex: 0
  };

  if (!columns || !data) {
    return null;
  }

  return (
    <thead className={classNames(styles.header, className)}>
      <tr>
        {columns.map((column, index) => {
          const currentColumn = columns[index];
          if (hiddenColumnIds && hiddenColumnIds.has(currentColumn.columnId)) {
            return null;
          }

          const Contents = () => (
            <>
              {isSelectable && selectableColumnIndex === index && (
                <HeaderStats
                  totalRows={data.length}
                  hiddenRowIds={hiddenRowIds}
                  key="selectable"
                />
              )}
              <TableHeaderCell {...column} key={column.columnId} />
            </>
          );

          return <Contents key={index} />;
        })}
      </tr>
    </thead>
  );
};

const HeaderStats = (props: {
  totalRows: number;
  hiddenRowIds: TableSelectedRowIds;
}) => {
  const { totalRows, hiddenRowIds } = props;

  const hiddenRowsCount = Object.keys(hiddenRowIds).length;
  const visibleRowsCount = totalRows - hiddenRowsCount;

  return (
    <th style={{ minWidth: '75px' }}>
      <div className={styles.rowsCount}>
        <span>
          <span className={styles.rowsCountText}>Showing </span>
          <span className={styles.rowsCountNumberProminent}>
            {formatNumber(visibleRowsCount)}
          </span>
          <span className={styles.rowsCountText}> of</span>
        </span>
        <span>
          <span>{formatNumber(totalRows)}</span>
          <span className={styles.rowsCountText}> rows</span>
        </span>
      </div>
    </th>
  );
};

export default TableHeader;
