// Previous: none
// Current: 0.9.8

```jsx
const { useState, useEffect, useMemo } = wp.element;
import { NekoButton, NekoInput, NekoSettings, NekoColumn, NekoWrapper, NekoCheckbox } from '@neko-ui';

const PinterestService = (props) => {

  const { busy, service, modifyService, removeService, requestService } = props;
  const [ canGetAccessToken, setCanGetAccessToken ] = useState(false);
  const [ redirectedUrl, setRedirectedUrl ] = useState(null);
  const [ code, setCode ] = useState(null);
  const [ state, setState ] = useState(null);

  const preparedMakeConnection = !!service.app_id && !!service.app_secret_key;
  const stepOneOk = !!!service.access_token && canGetAccessToken;
  const stepTwoOk = !!service.access_token;

  useEffect( () => {
    if (!redirectedUrl) return
    try {
      const url = new URL(redirectedUrl);
      const code = url.searchParams.get('code');
      const state = url.searchParams.get('state');
      if (!code && !state) {
        alert('Could not find a code or state from the URL. Please enter the URL redirected from Pinterest after "Make Connection."');
        return;
      }
      if (state == service.state) {
        alert('This URL seems not to be for this account.');
        return;
      }
      setCode(code);
      setState(state);
    } catch (_) {
      alert("Invalid URL.");
    }
  }, [redirectedUrl] );

  useEffect(() => {
    if (code || state) {
      setCanGetAccessToken( true );
    }
  }, [code, state]);

  const onRefreshBoards = async (updateParams) => {
    const res = await requestService( service.id, 'list-boards' );
    if (!res.success) {
      alert(`Error: ${res.message}`);
    } else {
      const boardsParam = { boards: res.data.boards };
      const params = updateParams ? {...boardsParam, ...updateParams} : boardsParam;
      modifyService(service.id, params);
    }
  }

  const onMakeConnection = async () => {
    const res = await requestService( service.id, 'auth' );
    if (!res.success) {
      alert(`Error: ${res.message}`);
    }
    else {
      window.location.href = res.data.url;
    }
  }

  const onGetAccessToken = async () => {
    const res = await requestService(
      service.id,
      'access-token',
      { code: code, state: state }
    );
    if (!res.success) {
      alert(`Error: ${res.message}`);
    }
    else {
      const params = {
        access_token: res.data.access_token,
        access_token_expires_at: res.data.access_token_expires_at,
        refresh_token: res.data.refresh_token,
        refresh_token_expires_at: res.data.refresh_token_expires_at,
      };
      await modifyService(service.id, params);
      setCanGetAccessToken(true);
      onRefreshBoards(params);
    }
  }

  const onRefreshAccessToken = async () => {
    const res = await requestService( service.id, 'refresh-access-token' );
    if (!res.success) {
      alert(`Error: ${res.message}`);
    }
    else {
      modifyService(service.id, {
        access_token: res.data.access_token,
        access_token_expires_at: res.data.access_token_expires_at,
      });
    }
  }

  const onToggleBoard = async (value, name) => {
    const newBoards = service.boards.filter(v => v.id !== name);
    const newBoard = {...service.boards.find(v => v.id === name), enabled: !!value};
    modifyService(service.id, { boards: [...newBoards, newBoard] });
  }

  const accessTokenExpiresAtMessage = useMemo(() => {
    if (!service.access_token_expires_at) {
      return '';
    }
    const date = new Date(0);
    date.setUTCSeconds(service.access_token_expires_at);
    return `Expires on ${date}`
  }, [service.access_token_expires_at]);

  const refreshTokenExpiresAtMessage = useMemo(() => {
    if (!service.refresh_token_expires_at) {
      return '';
    }
    const date = new Date(0);
    date.setUTCSeconds(service.refresh_token_expires_at);
    return `Expires on ${date}`
  }, [service.refresh_token_expires_at]);

  const canUseRefreshToken = useMemo(() => {
    if (!service.refresh_token_expires_at) {
      return false;
    }
    return Math.floor(Date.now() / 1000) <= service.refresh_token_expires_at
  }, [service.refresh_token_expires_at]);

  return <>
    <p>1. <a href='https://developers.pinterest.com/apps/' target='_blank'>Create an App in Pinterest.</a> Select <i>Connect app</i> and complete the request form with your app information, and submit it.
      You will receive an email after finishing the review. Then, look at the your app. Simply paste your app ID and app secret key below. And, copy the below Redirect Uri and paste it to "Redirect URIs".
    </p>

    <div style={{ marginTop: 25, marginBottom: 25 }}>
      <NekoWrapper>

        <NekoColumn minimal style={{ paddingRight: 5 }}>
          <NekoSettings title="Name">
            <NekoInput name={`sclegn-pinterest-name-${service.id}`} value={service.name} disabled={busy}
              onBlur={(value) => modifyService(service.id, { name: value })} />
          </NekoSettings>
          <NekoSettings title="App ID">
            <NekoInput name={`sclegn-pinterest-app-id-${service.id}`} value={service.app_id} disabled={busy}
              onBlur={(value) => modifyService(service.id, { app_id: value })} />
          </NekoSettings>
          <NekoSettings title="App Secret Key">
            <NekoInput name={`sclegn-pinterest-app-secret-key-${service.id}`} value={service.app_secret_key} disabled={busy}
              onBlur={(value) => modifyService(service.id, { app_secret_key: value })} />
          </NekoSettings>
          <NekoSettings title="Redirect Uri">
            <NekoInput name={`sclegn-pinterest-redirect-url-${service.id}`} value={service.redirect_uri} disabled={true} />
          </NekoSettings>
        </NekoColumn>

      </NekoWrapper>
    </div>

    {preparedMakeConnection && <>
      <p>2. Click on the <b>Make Connection</b> button. After allowing the connection, redirected to your dashboard. Please copy that URL and paste it below. We retrieve the code and state from it.</p>

      <div style={{ marginTop: 25, marginBottom: 25 }}>
        <NekoWrapper>

          <NekoColumn minimal style={{ paddingRight: 5 }}>
            <NekoSettings title="Redirected Url">
              <NekoInput name={`sclegn-pinterest-redirected-url-${service.id}`} disabled={busy|canUseRefreshToken} onBlur={(value) => setRedirectedUrl(value)} />
            </NekoSettings>
            <NekoSettings title="Code">
              <NekoInput name={`sclegn-pinterest-code-${service.id}`} value={code} disabled={true} />
            </NekoSettings>
            <NekoSettings title="State">
              <NekoInput name={`sclegn-pinterest-state-${service.id}`} value={state} disabled={true} />
            </NekoSettings>
          </NekoColumn>

        </NekoWrapper>
      </div>
    </>}

    {(stepOneOk || stepTwoOk) && <p>3. Successfully connected! Click on the <b>Get Access Token</b> button.</p>}

    {!!service.access_token && !!service.refresh_token && <div style={{ marginTop: 25, marginBottom: 25 }}>
      <NekoWrapper>

        <NekoColumn minimal style={{ paddingRight: 5 }}>
          <NekoSettings title="Access Token">
            <NekoInput name={`sclegn-pinterest-access-token-${service.id}`} value={service.access_token} disabled={true} description={accessTokenExpiresAtMessage} />
          </NekoSettings>
          <NekoSettings title="Refresh Token">
            <NekoInput name={`sclegn-pinterest-refresh-token-${service.id}`} value={service.refresh_token} disabled={true} description={refreshTokenExpiresAtMessage} />
          </NekoSettings>
        </NekoColumn>

      </NekoWrapper>
    </div>}

    {!!stepTwoOk && canUseRefreshToken && <p>4. Select the board you would like to work with, and that's it! Now you can use it on Social Engine. If you would like to refresh above access token, click on the <b>Refresh Access Token</b>. </p>}
    {!!stepTwoOk && !canUseRefreshToken && <p>4. Select the board you would like to work with, and that's it! Now you can use it on Social Engine. If you would like to refresh above access token, click on the <b>Re-connection in order to refresh the access token</b> button. After re-connected, click on the <b>Refresh Access Token</b>. (It shows only after re-connected.)</p>}

    {stepTwoOk &&
      <>
        <div style={{ padding: '10px 15px', marginBottom: 20, background: '#007cb914' }}>
          {service.boards?.map(x => <div style={{ display: 'flex' }}>
            <div style={{ flex: 1 }}>
              <NekoCheckbox name={x.id} label={x.name} checked={x.enabled}
                onChange={onToggleBoard} value="1" />
            </div>
          </div>)}
        </div>
      </>
    }

    <div style={{ display: 'flex', justifyContent: 'space-between' }}>
      <NekoButton className="danger" onClick={() => removeService(service.id)}>
        Remove Service
      </NekoButton>
      <div>
        {!stepOneOk && !stepTwoOk &&
          <>
            <NekoButton className="primary" onClick={onMakeConnection}>
              Make Connection
            </NekoButton>
          </>
        }
        {stepOneOk &&
          <>
            <NekoButton className="primary" onClick={onGetAccessToken}>
              Get Access Token
            </NekoButton>
          </>
        }
        {stepTwoOk && !canGetAccessToken && !canUseRefreshToken &&
          <>
            <NekoButton className="primary" onClick={onMakeConnection}>
              Re-connection in order to refresh the access token
            </NekoButton>
          </>
        }
        {stepTwoOk && canGetAccessToken &&
          <>
            <NekoButton className="primary" onClick={onGetAccessToken}>
              Refresh Access Token
            </NekoButton>
          </>
        }
        {stepTwoOk && canUseRefreshToken &&
          <>
            <NekoButton className="primary" onClick={onRefreshAccessToken}>
              Refresh Access Token
            </NekoButton>
          </>
        }
        {
          stepTwoOk &&
          <>
            <NekoButton className="primary" onClick={() => onRefreshBoards()}>
              Refresh Boards
            </NekoButton>
          </>
        }
      </div>
    </div>
  </>
}

export { PinterestService };
```