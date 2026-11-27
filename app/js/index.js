// Previous: none
// Current: 0.9.8

// React & Vendor Libs
const { render } = wp.element;
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      refetchOnWindowFocus: false,
      refetchOnMount: false,
      retry: false,
      placeholderData: (prev) => prev,
    }
  }
});

// Neko UI
import NekoUI, { jsonFetcher, setProUrl } from '@neko-ui';

// Every Pro badge and locked button in NekoUI links here (tagged), instead of the homepage.
setProUrl('https://meowapps.com/social-engine/');
import { Dashboard as CommonDashboard, mountCommonDashboard } from '@common';

// Social Engine
import Settings from '@app/components/Settings';
import Dashboard from '@app/components/Dashboard';
import { SocialEngineContextProvider } from './context';
import CreateSocialPostLink from './components/CreateSocialPostLink';

document.addEventListener('DOMContentLoaded', function (event) {
  // Settings
  const settings = document.getElementById('sclegn-admin-settings');
  if (settings) {
    render((<QueryClientProvider client={queryClient}><NekoUI><Settings /></NekoUI></QueryClientProvider>), settings);
  }

  // Dashboard

  const dashboard = document.getElementById('sclegn-dashboard');
  if (dashboard) {
    setTimeout(function () {
      console.log('🟢 Ready to create social post');
      render((<QueryClientProvider client={queryClient}>
        <NekoUI>
          <SocialEngineContextProvider>
            <Dashboard />
          </SocialEngineContextProvider>
        </NekoUI>
      </QueryClientProvider>), dashboard);
    }, 1000);
  }


  // Post action link
  const links = Array.from(document.getElementsByClassName('sclegn-create-social-post'));

  if (links.length) {
    setTimeout(function () {
      console.log('🟢 Ready to create social post');
      render(<QueryClientProvider client={queryClient}>
        <NekoUI>
          <SocialEngineContextProvider>
            <CreateSocialPostLink />
          </SocialEngineContextProvider>
        </NekoUI>
      </QueryClientProvider>, document.getElementById('wpfooter'));
    }, 1000);

  }

  // Common

  const meowDashboard = document.getElementById('meow-common-dashboard');
  if (meowDashboard) {
    // Only the newest copy of the shared dashboard renders (see common/js/dashboard/mount.js).
    mountCommonDashboard(() => render(<QueryClientProvider client={queryClient}>
      <NekoUI><CommonDashboard /></NekoUI>
    </QueryClientProvider>, meowDashboard));
  }


});
