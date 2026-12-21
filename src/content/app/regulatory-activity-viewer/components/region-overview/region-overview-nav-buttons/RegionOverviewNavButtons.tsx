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

import { useLocation, useNavigate } from 'react-router';

import RegionNavigationButtons, {
  type LocationInCallback
} from 'src/shared/components/region-navigation-buttons/RegionNavigationButtons';

type Props = {
  genomeId: string;
  location: { regionName: string; start: number; end: number };
  regionLength: number;
};

const RegionOverviewNavButtons = (props: Props) => {
  const navigate = useNavigate();
  const urlLocation = useLocation();

  const onLocationChange = ({ start, end }: LocationInCallback) => {
    const { regionName } = props.location;
    const { pathname, search } = urlLocation;

    const newLocation = `${regionName}:${start}-${end}`;

    const newSearchParams = new URLSearchParams(search);
    newSearchParams.set('location', newLocation);
    // for aesthetic purposes, prevent the colon in location query parameter from being encoded
    const newSearchParamsString = decodeURIComponent(
      newSearchParams.toString()
    );

    navigate(`${pathname}?${newSearchParamsString}`, { replace: true });
  };

  return (
    <RegionNavigationButtons
      viewportStart={props.location.start}
      viewportEnd={props.location.end}
      regionLength={props.regionLength}
      onChange={onLocationChange}
    />
  );
};

export default RegionOverviewNavButtons;
