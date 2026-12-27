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

import { MemoryRouter, useLocation } from 'react-router';
import { render } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import HelpMenu, { Props as HelpMenuProps } from './HelpMenu';

import menuData from './helpMenuFixture';

const jsdomScrollIntoView = Element.prototype.scrollIntoView; // probably undefined in jsdom; see https://github.com/jsdom/jsdom/issues/1695

const defaultProps: HelpMenuProps = {
  menu: menuData,
  currentUrl: '/help'
};

const CurrentPath = () => <output>{useLocation().pathname}</output>;

const renderMenu = (props: Partial<HelpMenuProps> = {}) =>
  render(
    <MemoryRouter initialEntries={['/help']}>
      <HelpMenu {...defaultProps} {...props} />
      <CurrentPath />
    </MemoryRouter>
  );

beforeAll(() => {
  Element.prototype.scrollIntoView = vi.fn();
});

afterAll(() => {
  Element.prototype.scrollIntoView = jsdomScrollIntoView;
});

describe('<HelpMenu>', () => {
  describe('collapsed menu', () => {
    it('renders top-level menu items in the menu bar', () => {
      const { container } = renderMenu();
      const menuBar = container.querySelector('.menuBar') as HTMLElement;
      const topMenuItems = menuData.items.map((item) => item.name);
      const renderedMenuItems = [...menuBar.querySelectorAll('.topMenuItem')];

      expect(
        topMenuItems.every((item) =>
          renderedMenuItems.find(
            (element) => element.textContent?.trim() === item
          )
        )
      ).toBe(true);
    });

    it('opens the megamenu when clicked', async () => {
      const { container, getByText } = renderMenu();
      expect(container.querySelector('.expandedMenuPanel')).toBeFalsy(); // start with a closed megamenu
      expect(() => getByText('Viewing Ensembl data')).toThrow(); // getByText will throw if it can't find an element
      const itemWithSubmenu = getByText('Using Ensembl');

      await userEvent.click(itemWithSubmenu);

      const expandedMenuPanel = container.querySelector('.expandedMenuPanel');
      const submenuItem = getByText('Viewing Ensembl data');

      expect(expandedMenuPanel).toBeTruthy();
      expect(expandedMenuPanel?.contains(submenuItem)).toBe(true);
    });
  });

  describe('expanded menu', () => {
    it('contains expandable submenus', async () => {
      const { container, getByText } = renderMenu();
      const itemWithSubmenu = getByText('Using Ensembl');

      await userEvent.click(itemWithSubmenu);
      const expandedMenuPanel = container.querySelector(
        '.expandedMenuPanel'
      ) as HTMLElement;

      expect(expandedMenuPanel.querySelectorAll('.submenu').length).toBe(1);

      const submenuItem = getByText('Viewing Ensembl data'); // this item corresponds to a collection of other menu items
      await userEvent.click(submenuItem);

      // clicking on a submenu collection item should expand another submenu
      expect(expandedMenuPanel.querySelectorAll('.submenu').length).toBe(2);
    });

    it('replaces the nested branch and closes the menu when following an article', async () => {
      const { container, getByText, queryByText } = renderMenu();

      await userEvent.click(getByText('Using Ensembl'));
      await userEvent.click(getByText('Viewing Ensembl data'));
      await userEvent.click(getByText('Genome browser'));
      expect(getByText('What is the Genome browser?')).toBeTruthy();

      await userEvent.click(getByText('Feature explorer'));
      expect(queryByText('What is the Genome browser?')).toBeNull();

      await userEvent.click(getByText('What is the Feature explorer?'));
      expect(container.querySelector('.expandedMenuPanel')).toBeNull();
      expect(
        getByText('/help/articles/what-is-the-feature-explorer')
      ).toBeTruthy();
    });

    it('clears open descendants when switching top-level collections', async () => {
      const { container, getByText, queryByText } = renderMenu({
        menu: {
          ...menuData,
          items: [
            ...menuData.items,
            {
              name: 'Reference',
              type: 'collection',
              items: [
                {
                  name: 'Reference article',
                  type: 'article',
                  url: '/help/reference'
                }
              ]
            }
          ]
        }
      });

      const usingEnsembl = getByText('Using Ensembl');
      await userEvent.click(usingEnsembl);
      await userEvent.click(getByText('Viewing Ensembl data'));
      expect(getByText('Genome browser')).toBeTruthy();

      const reference = getByText('Reference');
      await userEvent.click(reference);
      expect(reference.classList.contains('topMenuItemActive')).toBe(true);
      expect(queryByText('Genome browser')).toBeNull();
      expect(getByText('Reference article')).toBeTruthy();

      await userEvent.click(usingEnsembl);
      expect(getByText('Viewing Ensembl data')).toBeTruthy();
      expect(queryByText('Genome browser')).toBeNull();

      await userEvent.click(usingEnsembl);
      expect(container.querySelector('.expandedMenuPanel')).toBeNull();
    });
  });
});
