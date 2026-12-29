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

import { useEffect, useState, useRef } from 'react';
import classNames from 'classnames';
import { useNavigate, useLocation } from 'react-router';

import useHelpAppAnalytics from '../../hooks/useHelpAppAnalytics';

import Chevron from 'src/shared/components/chevron/Chevron';
import HelpMenuLink from './HelpMenuLink';

import type {
  Menu as MenuType,
  MenuArticleItem,
  MenuItem
} from 'src/shared/types/help-and-docs/menu';

import styles from './HelpMenu.module.css';

export type Props = {
  menu: MenuType;
  currentUrl: string;
};

const HelpMenu = (props: Props) => {
  const [openMenuPath, setOpenMenuPath] = useState<number[]>([]);
  const submenus = getOpenSubmenus(props.menu.items, openMenuPath);
  const openMenuIndex = submenus.length ? openMenuPath[0] : undefined;

  const { pathname } = useLocation();
  const navigate = useNavigate();
  const { trackTopLevelMenu, trackMegaNavItemClick } = useHelpAppAnalytics();

  const closeMegaMenu = () => {
    setOpenMenuPath([]);
  };

  const toggleMegaMenu = (menuIndex: number, menuName: string) => {
    if (openMenuIndex === menuIndex) {
      closeMegaMenu();
      return;
    }

    setOpenMenuPath([menuIndex]);
    trackTopLevelMenu(menuName);
  };

  const openSubmenu = (depth: number, index: number) => {
    setOpenMenuPath((path) =>
      path[depth + 1] === index ? path : [...path.slice(0, depth + 1), index]
    );
  };

  const handleHelpMenuLinkClick = (menuName: string) => {
    closeMegaMenu();
    trackTopLevelMenu(menuName);
  };

  const handleSubmenuLinkClick = (item: MenuArticleItem) => {
    closeMegaMenu();
    navigate(item.url);
    trackMegaNavItemClick(item.name, item.type);
  };

  const getTopLevelMenuItemClasses = (index: number) =>
    classNames(styles.topMenuItem, {
      [styles.topMenuItemActive]: openMenuIndex === index
    });

  const getHelpMenuLinkClasses = (url: string) =>
    classNames(styles.topMenuItem, {
      [styles.topMenuItemActive]:
        pathname === url && openMenuIndex === undefined
    });

  const topLevelItems = props.menu.items.map((item, index) => {
    return item.type === 'collection' ? (
      <span
        key={index}
        className={getTopLevelMenuItemClasses(index)}
        onClick={() => toggleMegaMenu(index, item.name)}
      >
        {item.name}
        <Chevron
          direction={openMenuIndex === index ? 'up' : 'down'}
          animate={true}
          className={styles.chevronVertical}
        />
      </span>
    ) : (
      <HelpMenuLink
        key={index}
        to={item.url}
        className={getHelpMenuLinkClasses(item.url)}
        onClick={() => handleHelpMenuLinkClick(item.name)}
      >
        {item.name}
      </HelpMenuLink>
    );
  });

  return (
    <div className={styles.helpMenu}>
      <div className={styles.menuBar}>{topLevelItems}</div>
      {submenus.length > 0 && (
        <>
          <div className={styles.expandedMenuPanel}>
            {submenus.map((items, depth) => (
              <Submenu
                key={depth}
                items={items}
                onCollectionClick={(index) => openSubmenu(depth, index)}
                onLinkClick={handleSubmenuLinkClick}
              />
            ))}
          </div>
          <div
            className={styles.backdrop}
            onMouseEnter={closeMegaMenu}
            onClick={closeMegaMenu}
          />
        </>
      )}
    </div>
  );
};

const getOpenSubmenus = (menuItems: MenuItem[], path: number[]) => {
  const submenus: MenuItem[][] = [];
  let items = menuItems;

  for (const index of path) {
    const item = items[index];
    if (item?.type !== 'collection') {
      break;
    }

    items = item.items;
    submenus.push(items);
  }

  return submenus;
};

type SubmenuProps = {
  items: MenuItem[];
  onCollectionClick: (index: number) => void;
  onLinkClick: (item: MenuArticleItem) => void;
};

const Submenu = ({ items, onCollectionClick, onLinkClick }: SubmenuProps) => {
  const submenuElementRef = useRef<HTMLUListElement>(null);

  useEffect(() => {
    submenuElementRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, []);

  return (
    <ul className={styles.submenu} ref={submenuElementRef}>
      {items.map((item, index) => (
        <li
          key={index}
          className={styles.submenuItem}
          onClick={() =>
            item.type === 'collection'
              ? onCollectionClick(index)
              : onLinkClick(item)
          }
        >
          {item.name}
          {item.type === 'collection' && (
            <Chevron direction="right" className={styles.chevronHorizontal} />
          )}
        </li>
      ))}
    </ul>
  );
};

export default HelpMenu;
