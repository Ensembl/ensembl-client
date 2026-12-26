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

import { useCallback, useEffect, useRef } from 'react';

import analyticsTracking from 'src/services/analytics-service';

import { type AnalyticsOptions } from 'src/analyticsHelper';
import { useAppSelector } from 'src/store';
import { getCurrentApp } from '../globalSelectors';

const useGlobalAnalytics = (target?: EventTarget | null) => {
  const appName = useAppSelector(getCurrentApp) || 'homepage';
  const appNameRef = useRef(appName);

  useEffect(() => {
    appNameRef.current = appName;
  }, [appName]);

  const handleAnalyticsCustomEvent = useCallback((event: Event) => {
    const payload = (event as CustomEvent<AnalyticsOptions>).detail;
    analyticsTracking.trackEvent({
      ...payload,
      app: payload.app ?? appNameRef.current
    });
  }, []);

  useEffect(() => {
    const eventTarget = target === undefined ? document : target;
    if (eventTarget === null) {
      return;
    }

    eventTarget.addEventListener('analytics', handleAnalyticsCustomEvent);
    return () => {
      eventTarget.removeEventListener('analytics', handleAnalyticsCustomEvent);
    };
  }, [target, handleAnalyticsCustomEvent]);
};

export default useGlobalAnalytics;
