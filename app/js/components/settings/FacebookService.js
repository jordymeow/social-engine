// Previous: none
// Current: 0.9.8

```javascript
import { NekoButton, NekoInput, NekoCheckbox, NekoSettings } from '@neko-ui';
import { useEffect } from 'react';

const FacebookService = (props) => {

  const { busy, service, modifyService, removeService, requestService } = props;

  const onRefreshAccounts = async () => {
    const res = await requestService(service.id, 'accounts')
    if (!res.success) {
      alert(`Error: ${res.message}`);
    }
    else {
      await modifyService(service.id, { accounts: res.data });
    }
  }

  const onRefreshLongLivedToken = async () => {
    const res = await requestService(service.id, 'long-live-token')
    if (!res.success) {
      alert(`Error: ${res.message}`);
    }
    else {
      modifyService(service.id, { long_lived_token: res.data.token, long_lived_token_expiresAt: res.data.expiresAt });
    }
  }

  let expiresAtMessage = "";
  if (service.long_lived_token_expiresAt) {
    let expiresOn = (new Date(service.long_lived_token_expiresAt));
    expiresAtMessage = `Expires on ${expiresOn}`
  }

  const onToggleAccount = async (value, name, type = 'facebook') => {
    const freshAccounts = [...service.accounts];
    for (let account of freshAccounts) {
      if (account.id == name) {
        account.enabled = !!value;
        continue;
      }
      if (type === 'instagram' && account?.instagram?.id === name) {
        account.instagram.enabled = !!value;
        break;
      }
    }
    modifyService(service.id, { accounts: freshAccounts });
  }

  const onToggleInstagramAccount = async (value, name) => {
    onToggleAccount(value, name, 'instagram');
  }

  useEffect(() => {
    if (service.short_lived_token || !service.long_lived_token) {
      onRefreshLongLivedToken();
    }
  }, [service.short_lived_token, service.long_lived_token]);

  useEffect(() => {
    if (service.short_lived_token && !service.accounts) {
      console.log('Refresh accounts...');
      onRefreshAccounts();
    }
  }, [service.long_lived_token, service.accounts]);

  const stepOneOk = !!service.app_secret;
  const stepTwoOk = stepOneOk && !!service.short_lived_token;
  const stepThreeOk = stepTwoOk || !!service.long_lived_token;
  const stepFourOk = stepThreeOk && !!service.accounts;

  return <>
    <p>
      <b> You can check our detailed documentation for the Facebook setup by clicking <a href='https://meowarts.notion.site/Setup-Facebook-aec7585fed99472f9a1b2bc32f974ee5?pvs=4' target='_blank'>here</a>.</b>
      <br /><br />
      <b>1.</b> <a href='https://developers.facebook.com/apps' target='_blank'>Create an App on Facebook</a>. Pick the <i>Manage integrations for your business</i> option, then choose <i>Business</i>. Keep it set to <i>In development</i>. No need to touch anything, simply paste your App ID and App Secret below.<br /><small style={{ lineHeight: '6px' }}>Note: If you use Instagram, you need to make sure your Instagram is a Business Acccount (free) and connected to one of your Facebook Pages. To learn more about this, click <a href="https://www.facebook.com/business/help/502981923235522" target="_blank">here</a>.</small>
    </p>

    <NekoSettings title="Name">
      <NekoInput name={`sclegn-facebook-name-${service.id}`} value={service.name} disabled={busy}
        description={service.app_id && <span>Quick Access:&nbsp;
          <a href={`https://developers.facebook.com/apps/${service.app_id}/settings/basic/`} target='_href'>
            Your FB App Settings
          </a>
        </span>}
        onBlur={(value) => modifyService(service.id, { name: value })} />
    </NekoSettings>

    <NekoSettings title="App ID">
      <NekoInput name={`sclegn-facebook-app-id-${service.id}`} value={service.app_id} disabled={busy}
        onBlur={(value) => modifyService(service.id, { app_id: value, app_secret: null, 
          short_lived_token: null, long_lived_token: null, long_lived_token_expiresAt: null })} />
    </NekoSettings>
    <NekoSettings title="App Secret">
      <NekoInput name={`sclegn-facebook-app-secret-${service.id}`} value={service.app_secret} disabled={busy}
        onBlur={(value) => modifyService(service.id, { app_secret: value,
          short_lived_token: null, long_lived_token: null, long_lived_token_expiresAt: null })} />
    </NekoSettings>

    {stepOneOk && <>
      <p><b>2.</b> <a href={`https://developers.facebook.com/tools/explorer/${service.app_id}/`} target="_blank">Generate an Access Token</a>. The Graph API Explorer makes this easy. Make sure there is at least "pages_show_list", "instagram_basic", "instagram_content_publish", "pages_read_engagement", "business_management" and "pages_manage_posts" in the <i>Permissions</i> section (you will need to add most of them). Then click on <b>Generate Access Token</b> button. Copy the Access Token, and paste it below.</p>

      <NekoSettings title="Access Token">
        <NekoInput name={`sclegn-facebook-access-token-${service.id}`} value={service.short_lived_token} disabled={busy}
          onBlur={(value) => modifyService(service.id, { short_lived_token: value,
            long_lived_token: null, long_lived_token_expiresAt: null })} />
      </NekoSettings>
    </>}

    {stepTwoOk && <>
      <NekoSettings title="Long-Lived Token">
        <NekoInput name={`sclegn-facebook-long-lived-token-${service.id}`} value={service.long_lived_token} disabled={busy} readOnly={true} description={expiresAtMessage} />
      </NekoSettings>
    </>}

    {stepFourOk && <>
      <p><b>3. </b>Select the FB pages and IG accounts you would like to work with, and that's it! You can refresh those accounts with the <b>Refresh Accounts</b> button.</p>
      <div style={{ padding: '10px 15px', marginBottom: 20, background: '#007cb914' }}>
        {service.accounts.map(x => <div style={{ display: 'flex' }}>
          <div style={{ flex: 1 }}>
            <NekoCheckbox name={x.id} label={x.name} checked={x.enabled}
              onChange={onToggleAccount} value="1" />
          </div>
          <div style={{ flex: 1 }}>
            {x.instagram && <NekoCheckbox name={x.instagram.id} label={x.instagram.name} checked={x.instagram.enabled}
              onChange={onToggleInstagramAccount} value="1" />}
          </div>
        </div>)}
      </div>
    </>}

    <div style={{ display: 'flex', justifyContent: 'space-between' }}>
      <NekoButton className="danger" onClick={() => removeService(service.id)}>
        Remove Service
      </NekoButton>
      <div>
        {stepTwoOk && <NekoButton className="primary" onClick={onRefreshLongLivedToken}>
          Refresh Long-Lived Token
        </NekoButton>}

        <NekoButton className="primary" onClick={onRefreshAccounts} disabled={!stepThreeOk}>
          Refresh Accounts
        </NekoButton>
      </div>
    </div>
  </>
}

export { FacebookService };
```