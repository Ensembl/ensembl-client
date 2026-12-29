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

import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import {
  TableContext,
  type TableContextType
} from 'src/shared/components/data-table/DataTable';

import TableActions from './TableActions';
import { defaultDataTableState } from 'src/shared/components/data-table/dataTableReducer';
import { createDataTableSampleData } from 'src/shared/components/data-table/DataTable.test';

import {
  type AllTableActions,
  DataTableColumns,
  TableAction
} from 'src/shared/components/data-table/dataTableTypes';

const columns: DataTableColumns = createDataTableSampleData(1, 10).columns;

const defaultProps = {
  ...defaultDataTableState,
  dispatch: vi.fn(),
  columns,
  filteredRows: [],
  rows: defaultDataTableState.data.map((row, index) => ({
    rowId: index,
    cells: row
  }))
};

describe('<TableActions />', () => {
  const tableActions = (props: Partial<TableContextType> = {}) => (
    <TableContext.Provider value={{ ...defaultProps, ...props }}>
      <TableActions />
    </TableContext.Provider>
  );

  const renderTableActions = (props: Partial<TableContextType> = {}) =>
    render(tableActions(props));

  let container: HTMLElement;

  beforeEach(() => {
    vi.resetAllMocks();
  });

  it('renders without error', () => {
    container = renderTableActions().container;
    expect(() => container).not.toThrow();
  });

  it('respects the disabledActions list', () => {
    container = renderTableActions({
      disabledActions: [TableAction.FILTERS, TableAction.FIND_IN_TABLE]
    }).container;

    const filterOption = document.querySelector(
      `option[value="${TableAction.FILTERS}"`
    );
    const defaultOption = document.querySelector(
      `option[value="${TableAction.FIND_IN_TABLE}"`
    );
    const downloadOption = document.querySelector(
      `option[value="${TableAction.DOWNLOAD_ALL_DATA}"`
    );

    expect(filterOption).toBe(null);
    expect(defaultOption).toBe(null);

    expect(downloadOption).not.toBe(null);
  });

  it('restores the original settings across repeated resets', async () => {
    const dispatch = vi.fn<(action: AllTableActions) => void>();
    const selectedRowIds = new Set([0]);
    const initialSettings = { currentPageNumber: 2, searchText: 'initial' };
    const { rerender } = renderTableActions({
      ...initialSettings,
      selectedRowIds,
      dispatch
    });

    selectedRowIds.add(1);
    rerender(
      tableActions({ currentPageNumber: 3, searchText: 'changed', dispatch })
    );

    const actions = screen.getByRole('combobox');
    await userEvent.selectOptions(actions, TableAction.RESTORE_DEFAULTS);
    const [firstRestore] = dispatch.mock.calls[0];
    expect(firstRestore).toMatchObject({
      type: 'restore_defaults',
      payload: { ...initialSettings, selectedRowIds: new Set([0]) }
    });

    if (firstRestore.type === 'restore_defaults') {
      firstRestore.payload.selectedRowIds?.add(2);
    }
    rerender(
      tableActions({
        currentPageNumber: 4,
        searchText: 'changed again',
        dispatch
      })
    );
    await userEvent.selectOptions(actions, TableAction.RESTORE_DEFAULTS);
    expect(dispatch.mock.calls[2][0]).toMatchObject({
      type: 'restore_defaults',
      payload: { ...initialSettings, selectedRowIds: new Set([0]) }
    });
  });
});
