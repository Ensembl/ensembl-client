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

import { useState } from 'react';

import { CircleLoader } from 'src/shared/components/loader';

import type { VideoArticleData } from 'src/shared/types/help-and-docs/article';

import styles from './HelpArticle.module.css';

type Props = {
  video: VideoArticleData;
};

const VideoArticle = ({ video }: Props) => (
  <div className={styles.videoArticle}>
    <VideoPlayer key={video.youtube_id} youtubeId={video.youtube_id} />
  </div>
);

const VideoPlayer = ({ youtubeId }: { youtubeId: string }) => {
  const [isLoading, setIsLoading] = useState(true);

  return (
    <div className={styles.videoWrapper}>
      {isLoading && (
        <div className={styles.videoLoadingIndicator}>
          <CircleLoader />
        </div>
      )}
      <iframe
        onLoad={() => setIsLoading(false)}
        src={`https://www.youtube.com/embed/${youtubeId}`}
        allowFullScreen
        frameBorder="0"
      />
    </div>
  );
};

export default VideoArticle;
