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

import type { ReactNode } from 'react';

import styles from './Table.module.css';

/** A single-cell row spanning the visible columns of the preceding row. */
const RowFooter = (props: { colSpan: number; children?: ReactNode }) => (
  <tr className={styles.rowFooter}>
    {props.colSpan > 0 && <td colSpan={props.colSpan}>{props.children}</td>}
  </tr>
);

export default RowFooter;
