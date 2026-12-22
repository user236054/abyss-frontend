import { apiRequest } from './apiClient.js';

export function registerUser(publicKey) {
  return apiRequest('/users', { method: 'POST', body: { public_key: publicKey } });
}

export function requestChallenge() {
  return apiRequest('/generate-challenge');
}

export function submitChallenge(challengeId, signedMessage) {
  return apiRequest('/login', {
    method: 'POST',
    body: { challenge_id: challengeId, signed_message: signedMessage },
  });
}

export async function inspectPublicKey(armoredKey) {
  const openpgp = await import('openpgp');
  const key = await openpgp.readKey({ armoredKey });
  return {
    fingerprint: key.getFingerprint().toUpperCase(),
    userIds: key.getUserIDs(),
  };
}

export function fetchCurrentUser(token) {
  return apiRequest('/user', { token });
}

export function logout(token) {
  return apiRequest('/logout', { method: 'DELETE', token });
}
