// Previous: none
// Current: 0.9.8

// React & Vendor Libs
const { useState } = wp.element;

// NekoUI
import { NekoButton } from '@neko-ui';

const CopyableField = ({ value, label, style = {} }) => {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      console.error('Failed to copy:', err);
    }
  };

  return (
    <div style={{
      display: 'flex',
      alignItems: 'center',
      gap: '10px',
      marginBottom: '10px',
      ...style
    }}>
      {label && <strong style={{ minWidth: '100px' }}>{label}:</strong>}
      <code style={{
        flex: 1,
        padding: '8px 12px',
        background: '#00000014',
        borderRadius: '4px',
        fontSize: '13px',
        fontFamily: 'monospace',
        wordBreak: 'break-all'
      }}>
        {value}
      </code>
      <NekoButton
        rounded
        icon={copied ? 'check' : 'copy'}
        onClick={handleCopy}
        style={{ flexShrink: 0 }}
      />
    </div>
  );
};

export default CopyableField;
