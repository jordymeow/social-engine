// Previous: none
// Current: 0.9.8

import { NekoButton, NekoInput, NekoSettings, NekoColumn, NekoWrapper, NekoCheckboxGroup, NekoCheckbox } from '@neko-ui';

const TwitterService = (props) => {

  const { busy, service, modifyService, removeService, requestService } = props;

  const onVerifySettings = async () => {
    const res = await requestService(service.id);
    if (!res.success) {
      alert(`Error: ${res.message}`);
    }
    else {
      alert("The connection was successful!");
    }
  }

  return <>
    <b> You can check our detailed documentation for the Twitter/X setup by clicking <a href='https://meowarts.notion.site/Setup-Twitter-s-API-8154ecdbf2544724b8a5bcfe5815c086?pvs=4' target='_blank'>here</a>.</b>
    <br />
    <p>You need to connect your WordPress to your Twitter account. To do this, please create a new app on Twitter by clicking <a href='https://developer.twitter.com/en/portal/apps/new' target='_blank'>here</a>. You will need to edit the App Permissions and allow "Read and Write". When everything looks good, click on "Verify Settings".</p>

    <div style={{ marginTop: 25, marginBottom: 25 }}>
      <NekoWrapper>

        <NekoColumn minimal style={{ paddingRight: 5 }}>
          <NekoSettings title="Name">
            <NekoInput name={`sclegn-twitter-name-${service.id}`} value={service.name} disabled={busy}
              onBlur={(value) => modifyService(service.id, { name: value })} />
          </NekoSettings>
          <NekoSettings title="API Key">
            <NekoInput name={`sclegn-twitter-api-key-${service.id}`} value={service.api_key} disabled={busy}
              onBlur={(value) => modifyService(service.id, { api_key: value })} />
          </NekoSettings>
          <NekoSettings title="API Secret Key">
            <NekoInput name={`sclegn-twitter-api-secert-key-${service.id}`} value={service.api_secret_key} disabled={busy}
              onBlur={(value) => modifyService(service.id, { api_secret_key: value })} />
          </NekoSettings>
          <NekoSettings title="Blue Badge">
            <NekoCheckboxGroup max="1">
              <NekoCheckbox name={`sclegn-twitter-blue-badge-${service.id}`} label="Enable" value="1" checked={service.blue_badge} disabled={busy}
                onChange={(value) => modifyService(service.id, { blue_badge: value })} />
            </NekoCheckboxGroup>
          </NekoSettings>
        </NekoColumn>

        <NekoColumn minimal style={{ paddingLeft: 5 }}>
          <NekoSettings title="Access Token">
            <NekoInput name={`sclegn-twitter-access-token-${service.id}`} value={service.access_token} disabled={busy}
              onBlur={(value) => modifyService(service.id, { access_token: value })} />
          </NekoSettings>
          <NekoSettings title="Access Token Secret">
            <NekoInput name={`sclegn-twitter-access-token-secret-${service.id}`} value={service.access_token_secret} disabled={busy}
              onBlur={(value) => modifyService(service.id, { access_token_secret: value })} />
          </NekoSettings>
        </NekoColumn>

      </NekoWrapper>
    </div>

    <div style={{ display: 'flex', justifyContent: 'space-between' }}>
      <NekoButton className="danger" onClick={() => removeService(service.id)}>
        Remove Service
      </NekoButton>
      <div>
        <NekoButton className="primary" onClick={onVerifySettings}>
          Verify Settings
        </NekoButton>
      </div>
    </div>
  </>
}

export { TwitterService };