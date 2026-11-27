// Previous: none
// Current: 0.9.8

```jsx
const { useState, useEffect } = wp.element;
import { NekoButton, NekoInput, NekoSettings, NekoColumn, NekoWrapper, NekoCheckbox } from '@neko-ui';
import { set } from 'date-fns';

const LinkedInService = (props) => {

  const { busy, service, modifyService, removeService, requestService } = props;
  const [ canGetAccessToken, setCanGetAccessToken ] = useState(false);

  const [ organization, setOrganization ] = useState(null);
  const [ user, setUser ] = useState(null);

  useEffect( () => {
    const url = new URL(window.location);
    if ( !service.state || !url.searchParams.has( 'state' ) || !url.searchParams.has( 'code' ) || !url.searchParams.has( 'sclegn_settings_linkedin' ) ) return;
    if ( url.searchParams.get( 'sclegn_settings_linkedin' ) != service.id ) return;

    setCanGetAccessToken( true );
  }, [] );

  const onMakeConnection = async () => {
    const res = await requestService( service.id, 'auth' );
    if (!res.success) {
      alert(`Error: ${res.message}`);
    }
    else {
      await modifyService(service.id, { state: res.data.state });
      window.location.href = res.data.url;
    }
  }

  const onGetUserInfo = async () => {
    const res = await requestService( service.id, 'user-info' );
    if (!res.success) {
      alert(`Error: ${res.message}`);
    }
    else {

      if( res.data.organization?.length == 0 || res.data.user?.length == 0 ) {
        console.warn("The user info request was empty. You might not be able to connect to Linkedin API right now.");
        return;
      } 

      setOrganization(res.data.organization);
      setUser(res.data.user);
    }
  }

  const onGetAccessToken = async () => {
    const url = new URL(window.location);
    const res = await requestService(
      service.id,
      'access-token',
      { code: url.searchParams.get( 'code' ), state: url.searchParams.get( 'state' ) }
    );
    if (!res.success) {
      alert(`Error: ${res.message}`);
    }
    else {
      modifyService(service.id, {
        state: '',
        access_token: res.data.token,
        expires_at: res.data.expiresAt
      });
      setCanGetAccessToken(true);
    }
  }

  let expiresAtMessage = "";
  if (service.expires_at) {
    const date = new Date(0);
    date.setUTCSeconds(service.expires_at);
    expiresAtMessage = `Expires on ${date}`
  }

  const stepOneOk = !!service.access_token && canGetAccessToken;
  const stepTwoOk = !!service.access_token;

  return <>
    <p>1. <a href='https://www.linkedin.com/developers/apps/new' target='_blank'>Create an App in LinkedIn.</a> Then, look at the Auth tab in your app. Simply paste your Client ID and Client Secret below.
      And, copy the below Redirect Url and paste it to "Authorized redirect URLs for your app" on the same tab in your app.
    </p>

    <div style={{ marginTop: 25, marginBottom: 25 }}>
      <NekoWrapper>

        <NekoColumn minimal style={{ paddingRight: 5 }}>
          <NekoSettings title="Name">
            <NekoInput name={`sclegn-linkedin-name-${service.id}`} value={service.name} disabled={busy}
              onBlur={(value) => modifyService(service.id, { name: value })} />
          </NekoSettings>
          <NekoSettings title="Client ID">
            <NekoInput name={`sclegn-linkedin-client-id-${service.id}`} value={service.client_id} disabled={busy}
              onBlur={(value) => modifyService(service.id, { client_id: value })} />
          </NekoSettings>
          <NekoSettings title="Client Secret">
            <NekoInput name={`sclegn-linkedin-client-secret-${service.id}`} value={service.client_secret} disabled={busy}
              onBlur={(value) => modifyService(service.id, { client_secret: value })} />
          </NekoSettings>
          <NekoSettings title="Community Management">
            <NekoCheckbox
              name={`sclegn-linkedin-community-management-${service.id}`}
              checked={service.community_management || false}
              disabled={busy}
              onChange={(checked) => modifyService(service.id, { community_management: checked })}
              label="Enable"
              description="Enable this if you would like to post to your company page. This requires your LinkedIn app to have access to the Community Management API."
            />
          </NekoSettings>
          <NekoSettings title="Redirect Url">
            <NekoInput name={`sclegn-linkedin-redirect-url-${service.id}`} value={service.redirect_url} disabled={true} />
          </NekoSettings>
        </NekoColumn>

      </NekoWrapper>
    </div>

    <p>2. Next, move to the Product tab in your app. Add "Share on LinkedIn" and "Sign In with LinkedIn" products. After you can see them in Added products, click on the <b>Make Connection</b> button.</p>

    {(stepOneOk && stepTwoOk) && <p>3. Successfully connected! Click on the <b>Get Access Token</b> button.</p>}

    {!!service.access_token && <div style={{ marginTop: 25, marginBottom: 25 }}>
      <NekoWrapper>

        <NekoColumn minimal style={{ paddingRight: 5 }}>
          <NekoSettings title="Access Token">
            <NekoInput name={`sclegn-linkedin-access-token-${service.id}`} value={service.access_token} disabled={true} description={expiresAtMessage} />
          </NekoSettings>
        </NekoColumn>

      </NekoWrapper>
    </div>}

    <p>Complete! Now you can use it on Social Engine. If you would like to refresh above access token, click on the <b>Re-connection in order to refresh the access token</b> button. After re-connected, click on the <b>Refresh Access Token</b>. (It shows only after re-connected.)</p>
    
    
    { user && user.serviceErrorCode &&
      <div style={{
        display: 'flex',
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        width: 'auto',
        padding: '10px',
        borderRadius: '3px',
        backgroundColor: '#f6f8fa',
        border: '1px solid #e1e4e8',
        margin: '5px'
      }}>
        <p style={{margin: '0', fontSize: '12px', color: '#586069'}}>
          ⚠️ User info: {user.message}
        </p>
      </div>
    }


    { organization && organization.serviceErrorCode &&
      <div style={{
        display: 'flex',
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        width: 'auto',
        padding: '10px',
        borderRadius: '3px',
        backgroundColor: '#f6f8fa',
        border: '1px solid #e1e4e8',
        margin: '5px'
      }}>
        <p style={{margin: '0', fontSize: '12px', color: '#586069'}}>
          ⚠️ Organization info: {organization.message}
        </p>
      </div>
    }



    { user && !user.serviceErrorCode && 
      <div style={{
        display: 'flex',
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        width: 'auto',
        padding: '20px',
        borderRadius: '5px',
        backgroundColor: '#fbfbfb',
        border: '1px solid #ddd',
        margin: '10px'
      }}>
        <img src={user.picture} alt="User" style={{
          width: '100px',
          height: '100px',
          borderRadius: '50%',
          objectFit: 'cover',
          marginRight: '10px'
        }} />
        <div style={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'flex-start',
          justifyContent: 'center',
        }}>
          <h2 style={{margin: '0', fontSize: '18px'}}>{user.given_name} {user.family_name}</h2>
          <p style={{margin: '1px 0', fontSize: '14px', color: '#888'}}>{user.email}</p>
          <p style={{margin: '1px 0', fontSize: '14px', color: '#888'}}>{user.locale?.language}, {user.locale?.country}</p>
          <p style={{margin: '1px 0', fontSize: '14px', color: user.email_verified ? '#4caf50' : '#f44336'}}>
            {user.email_verified ? 'Email Verified' : 'Email Not Verified'}
          </p>
        </div>

        { organization && organization.status == 403 &&
        <p style={{color: 'red', marginLeft: 15}}>Your LinkedIn application doesn't have access to the Community Management API. This means you can only send social post to your own profile. If you would like to send social post to your company page, please contact LinkedIn to get access to the Community Management API.</p>
    }

    { organization && organization.status != undefined &&
        <p style={{color: 'green', marginLeft: 15}}>Your LinkedIn application has access to the Community Management API. Social Engine can't send social post to your company page just yet, but it will be available soon.</p>
    }
      </div>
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
        {stepTwoOk && !canGetAccessToken &&
          <>
            <NekoButton className="secondary" onClick={onMakeConnection}>
              Re-connection in order to refresh the access token
            </NekoButton>
            <NekoButton className="primary" onClick={onGetUserInfo}>
              Get User Info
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
      </div>
    </div>
  </>
}

export { LinkedInService };
```