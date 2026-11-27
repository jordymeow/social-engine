// Previous: none
// Current: 0.9.8

import { NekoButton, NekoInput, NekoSettings, NekoColumn, NekoWrapper } from '@neko-ui';

const MastodonService = (props) => {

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
    <p>You need to connect your WordPress to your Mastodon account. To do this, please create a New Application on Mastodon (it depends on the server where you registered). Make sure the App Permissions allow "read", "write" and "write:media". When everything looks good, click on "Verify Settings".</p>

    <div style={{ marginTop: 25, marginBottom: 25 }}>
      <NekoWrapper>

        <NekoColumn minimal style={{ paddingRight: 5 }}>
          <NekoSettings title="Name">
            <NekoInput name={`sclegn-mastodon-name-${service.id}`} value={service.name} disabled={busy}
              onBlur={(value) => modifyService(service.id, { name: value })} />
          </NekoSettings>
          <NekoSettings title="Website">
            <NekoInput name={`sclegn-mastodon-website-${service.id}`} value={service.website} disabled={busy}
              onBlur={(value) => modifyService(service.id, { website: value })} />
          </NekoSettings>
          <NekoSettings title="Access Token">
            <NekoInput name={`sclegn-mastodon-access-token-${service.id}`} value={service.access_token} disabled={busy}
              onBlur={(value) => modifyService(service.id, { access_token: value })} />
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

export { MastodonService };