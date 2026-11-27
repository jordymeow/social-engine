// Previous: none
// Current: 0.9.8

import { NekoButton, NekoInput, NekoSettings } from '@neko-ui';
import { FacebookService } from './FacebookService';
import { TwitterService } from './TwitterService';
import { LinkedInService } from './LinkedInService';
import { PinterestService } from './PinterestService';
import { MastodonService } from './MastodonService';

const FactoryService = (props) => {
  if (props?.service?.type === 'facebook') {
    return <FacebookService {...props} />
  }
  else if (props?.service?.type === 'twitter') {
    return <TwitterService {...props} />
  }
  else if (props?.service?.type === 'linkedin') {
    return <LinkedInService {...props} />
  }
  else if (props?.service?.type === 'pinterest') {
    return <PinterestService {...props} />
  }
  else if (props?.service?.type === 'mastodon') {
    return <MastodonService {...props} />
  }
  return <>Unknown Service</>;
}

export { FactoryService };