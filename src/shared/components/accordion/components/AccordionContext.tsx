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

import {
  createContext,
  useState,
  useEffect,
  useEffectEvent,
  PureComponent,
  type ReactNode
} from 'react';

import AccordionStore, {
  type InjectedButtonAttributes,
  type InjectedHeadingAttributes,
  type InjectedPanelAttributes
} from '../helpers/AccordionStore';
import type { UUID } from './ItemContext';

export interface ProviderProps {
  preExpanded?: UUID[];
  allowMultipleExpanded?: boolean;
  allowZeroExpanded?: boolean;
  children?: ReactNode;
  onChange?(args: UUID[]): void;
}

export interface AccordionContext {
  allowMultipleExpanded?: boolean;
  allowZeroExpanded?: boolean;
  toggleExpanded(uuid: UUID): void;
  isItemDisabled(uuid: UUID): boolean;
  isItemExpanded(uuid: UUID): boolean;
  getPanelAttributes(uuid: UUID): InjectedPanelAttributes;
  getHeadingAttributes(uuid: UUID): InjectedHeadingAttributes;
  getButtonAttributes(uuid: UUID): InjectedButtonAttributes;
}

const Context = createContext(null as AccordionContext | null);

const emptyExpansion: UUID[] = [];

export const Provider = (props: ProviderProps) => {
  const { preExpanded = emptyExpansion } = props;
  const [store, setStore] = useState(
    () =>
      new AccordionStore({
        allowMultipleExpanded: props.allowMultipleExpanded ?? false,
        allowZeroExpanded: props.allowZeroExpanded ?? false,
        expanded: preExpanded
      })
  );

  const [previousPreExpanded, setPreviousPreExpanded] = useState(preExpanded);
  if (previousPreExpanded !== preExpanded) {
    setPreviousPreExpanded(preExpanded);
    const hasDifferentItems = store.expanded.some(
      (uuid) => !preExpanded.includes(uuid)
    );
    if (store.expanded.length !== preExpanded.length || hasDifferentItems) {
      setStore(store.setExpanded(preExpanded));
    }
  }

  const notifyChange = useEffectEvent((expanded: UUID[]) => {
    props.onChange?.(expanded);
  });

  useEffect(() => {
    notifyChange(store.expanded);
  }, [store.expanded]);

  const toggleExpanded = (key: UUID): void => {
    setStore((currentStore) => currentStore.toggleExpanded(key));
  };

  const isItemDisabled = (key: UUID): boolean => {
    return store.isItemDisabled(key);
  };

  const isItemExpanded = (key: UUID): boolean => {
    return store.isItemExpanded(key);
  };

  const getPanelAttributes = (key: UUID): InjectedPanelAttributes => {
    return store.getPanelAttributes(key);
  };

  const getHeadingAttributes = (): InjectedHeadingAttributes => {
    return store.getHeadingAttributes();
  };

  const getButtonAttributes = (key: UUID): InjectedButtonAttributes => {
    return store.getButtonAttributes(key);
  };

  const { allowZeroExpanded, allowMultipleExpanded } = store;

  return (
    <Context.Provider
      value={{
        allowMultipleExpanded,
        allowZeroExpanded,
        getButtonAttributes,
        getHeadingAttributes,
        getPanelAttributes,
        isItemDisabled,
        isItemExpanded,
        toggleExpanded
      }}
    >
      {props.children || null}
    </Context.Provider>
  );
};

export class Consumer extends PureComponent<{
  children(container: AccordionContext): ReactNode;
}> {
  public renderChildren = (container: AccordionContext | null): ReactNode => {
    return container ? this.props.children(container) : null;
  };

  public render() {
    return <Context.Consumer>{this.renderChildren}</Context.Consumer>;
  }
}
