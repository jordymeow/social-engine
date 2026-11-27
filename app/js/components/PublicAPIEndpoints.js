// Previous: none
// Current: 0.9.8

// React & Vendor Libs
const { Fragment } = wp.element;

// NekoUI
import { NekoButton, NekoBlock } from '@neko-ui';

const PublicAPIEndpoints = ({ apiToken, baseUrl, setCurlModal }) => {
  return (
    <NekoBlock className="primary" title="Available Endpoints">
        <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>

          {/* POST /post */}
          <div style={{ padding: 15, border: '1px solid #ddd', borderRadius: 8, background: '#f8f8f8' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <span style={{ padding: '2px 8px', backgroundColor: '#2196F3', color: 'white', borderRadius: 4, fontSize: 12, fontWeight: 600 }}>POST</span>
                <code style={{ fontSize: 14 }}>/wp-json/social-engine/api/v1/post</code>
              </div>
              <NekoButton
                size="small"
                className="secondary"
                icon="zap"
                onClick={() => setCurlModal({
                  isOpen: true,
                  title: 'Create Social Post',
                  command: `curl -X POST "${baseUrl}/wp-json/social-engine/api/v1/post" \\\n  -H "Authorization: Bearer ${apiToken || 'YOUR_TOKEN'}" \\\n  -H "Content-Type: application/json" \\\n  -d '{\n    "content": "Hello from the API!",\n    "status": "publish",\n    "use_default_account": true\n  }'`
                })}
                title="Show cURL command"
              >
                cURL
              </NekoButton>
            </div>
            <p style={{ margin: '8px 0', color: '#666', fontSize: 13 }}>Create and optionally publish a social post to your configured social media accounts</p>
            <div style={{ marginTop: 10 }}>
              <strong style={{ fontSize: 13 }}>Parameters:</strong>
              <ul style={{ marginLeft: 20, marginTop: 5, fontSize: 13 }}>
                <li><code>content</code> (required): The text content of the post</li>
                <li><code>images</code> (optional): Array of attachment IDs</li>
                <li><code>status</code> (optional): 'publish' or 'draft' (default: 'publish')</li>
                <li><code>use_default_account</code> (optional): Use default account (default: true)</li>
                <li><code>service_id</code> (optional): Service ID (if not using default)</li>
                <li><code>account_id</code> (optional): Account ID (if not using default)</li>
                <li><code>service_type</code> (optional): Service type (if not using default)</li>
              </ul>
            </div>
          </div>

          {/* GET /accounts */}
          <div style={{ padding: 15, border: '1px solid #ddd', borderRadius: 8, background: '#f8f8f8' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <span style={{ padding: '2px 8px', backgroundColor: '#4CAF50', color: 'white', borderRadius: 4, fontSize: 12, fontWeight: 600 }}>GET</span>
                <code style={{ fontSize: 14 }}>/wp-json/social-engine/api/v1/accounts</code>
              </div>
              <NekoButton
                size="small"
                className="secondary"
                icon="zap"
                onClick={() => setCurlModal({
                  isOpen: true,
                  title: 'List Accounts',
                  command: `curl -X GET "${baseUrl}/wp-json/social-engine/api/v1/accounts?type=twitter" \\\n  -H "Authorization: Bearer ${apiToken || 'YOUR_TOKEN'}"`
                })}
                title="Show cURL command"
              >
                cURL
              </NekoButton>
            </div>
            <p style={{ margin: '8px 0', color: '#666', fontSize: 13 }}>Get a list of all configured social media accounts</p>
            <div style={{ marginTop: 10 }}>
              <strong style={{ fontSize: 13 }}>Query Parameters (optional):</strong>
              <ul style={{ marginLeft: 20, marginTop: 5, fontSize: 13 }}>
                <li><code>name</code>: Filter by account name</li>
                <li><code>type</code>: Filter by service type (twitter, facebook, etc)</li>
              </ul>
            </div>
          </div>

        </div>
    </NekoBlock>
  );
};

export default PublicAPIEndpoints;
