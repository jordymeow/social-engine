// Previous: none
// Current: 0.9.8

import { nekoFetch } from '@neko-ui';
import { apiUrl, restNonce } from '@app/settings';

const refreshLogs = async () => {
  try {
    const res = await nekoFetch(`${apiUrl}/get_logs`, { nonce: restNonce, method: 'GET' });
    return res.data;
  }
  catch (err) {
    throw new Error(err.message);
  }
};

const clearLogs = async () => {
  try {
    await nekoFetch(`${apiUrl}/clear_logs`, { nonce: restNonce });
  }
  catch (err) {
    throw new Error(err.message);
  }
};



export {
    refreshLogs,
    clearLogs,
};

