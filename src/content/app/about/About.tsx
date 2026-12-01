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

import { useEffect } from 'react';
import { useLocation, Link } from 'react-router';
import classNames from 'classnames';

import * as urlFor from 'src/shared/helpers/urlHelper';

import { useAppDispatch } from 'src/store';

import {
  useGetHelpArticleQuery,
  useGetHelpMenuQuery
} from 'src/content/app/help/state/api/helpApiSlice';
import { updatePageMeta } from 'src/shared/state/page-meta/pageMetaSlice';
import { isMissingResourceError } from 'src/shared/state/api-slices/restSlice';

import {
  createAboutPageTitle,
  ABOUT_PAGE_FALLBACK_DESCRIPTION
} from './helpers/aboutPageMetaHelpers';

import { buildBreadcrumbs } from '../help/Help';

import {
  TextArticle,
  RelatedArticles,
  HelpArticleGrid
} from 'src/shared/components/help-article';
import HelpMenu from 'src/content/app/help/components/help-menu/HelpMenu';
import Breadcrumbs from 'src/shared/components/breadcrumbs/Breadcrumbs';
import { CircleLoader } from 'src/shared/components/loader';
import CommunicationPanelButton from 'src/shared/components/communication-framework/CommunicationPanelButton';
import { NotFoundErrorScreen } from 'src/shared/components/error-screen';
import SocialMediaLinks from 'src/shared/components/social-media-links/SocialMediaLinks';
import EnsemblMarkIcon from 'src/shared/components/ensembl-mark-icon/EnsemblMarkIcon';

import helpStyles from '../help/Help.module.css';
import styles from './About.module.css';

const About = () => {
  const { pathname } = useLocation();
  const dispatch = useAppDispatch();

  const { currentData: menu } = useGetHelpMenuQuery({ name: 'about' });

  const { currentData: article, error: articleError } = useGetHelpArticleQuery({
    pathname
  });

  let breadcrumbs: string[] = [];

  useEffect(() => {
    if (!article) {
      return;
    }

    dispatch(
      updatePageMeta({
        title: createAboutPageTitle(article.title),
        description: article.description || ABOUT_PAGE_FALLBACK_DESCRIPTION
      })
    );
  }, [article, dispatch]);

  if (isMissingResourceError(articleError)) {
    return <NotFoundErrorScreen />;
  }

  if (menu) {
    breadcrumbs = buildBreadcrumbs(menu, { url: pathname });
  }

  return (
    <div
      className={classNames(helpStyles.help, {
        [styles.readable]: pathname === '/about' || pathname === '/about/'
      })}
    >
      <AppBar />
      {menu && <HelpMenu menu={menu} currentUrl={pathname} />}
      <div className={helpStyles.main}>
        <div
          className={classNames(
            helpStyles.breadcrumbsContainer,
            styles.breadcrumbsContainer
          )}
        >
          <Breadcrumbs breadcrumbs={breadcrumbs} />
        </div>
        <div className={helpStyles.articleContainer}>
          <HelpArticleGrid className={styles.articleGrid}>
            {article?.type === 'article' ? (
              <TextArticle article={article} />
            ) : (
              <div className={styles.spinnerContainer}>
                <CircleLoader />
              </div>
            )}
            <aside className={styles.aside}>
              {!!article?.related_articles.length && (
                <RelatedArticles
                  title="More about…"
                  articles={article.related_articles}
                  highlightActiveArticle={true}
                />
              )}
              <SocialMediaLinks className={styles.socialMediaLinks} />
            </aside>
          </HelpArticleGrid>
        </div>
      </div>
    </div>
  );
};

const AppBar = () => {
  return (
    <div className={helpStyles.appBar}>
      <div className={styles.leftCorner}>
        <EnsemblMarkIcon />
        <span>About Ensembl</span>
      </div>
      <div className={helpStyles.rightCorner}>
        <Link to={urlFor.contactUs()}>Contact us</Link>
        <CommunicationPanelButton className={helpStyles.communicationButton} />
      </div>
    </div>
  );
};

export default About;
