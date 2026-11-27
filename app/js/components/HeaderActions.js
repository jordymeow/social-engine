// Previous: none
// Current: 0.9.8

// NekoUI
import { NekoButton } from '@neko-ui';

import i18n from '@app/i18n';

// One header row for every Social Engine page: the plugin's pages (icon and label), then the
// page's own actions (children, e.g. Revive Posts on the Dashboard), then the Tutorial (?) and
// Settings (wrench) as icons with no label, always last, like AI Engine. The current page is
// marked active, never hidden: a row that changes from page to page reads as a bug.
const PAGES = [
  { key: 'dashboard', icon: 'calendar-month', url: 'edit.php?page=sclegn_dashboard', label: () => i18n.COMMON.DASHBOARD },
];

const HeaderActions = ({ current, children }) => (
  <div style={{ display: 'flex', justifyContent: 'flex-end', alignItems: 'center' }}>
    {PAGES.map(p => (
      <NekoButton key={p.key} variant="header" active={p.key === current} icon={p.icon}
        onClick={() => { if (p.key !== current) location.href = p.url; }}>
        {p.label()}
      </NekoButton>
    ))}
    {children}
    <NekoButton variant="header" icon="question" title={i18n.COMMON.TUTORIAL} aria-label={i18n.COMMON.TUTORIAL}
      onClick={() => window.open('https://meowapps.com/social-engine/tutorial/?utm_source=social-engine&utm_medium=plugin-tutorial', '_blank')} />
    <NekoButton variant="header" icon="tools" title={i18n.COMMON.SETTINGS} aria-label={i18n.COMMON.SETTINGS} active={current === 'settings'}
      onClick={() => { if (current !== 'settings') location.href = 'admin.php?page=sclegn_settings'; }} />
  </div>
);

export default HeaderActions;
