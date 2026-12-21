import { apiRequest } from './apiClient.js';

export function registerUser(publicKey) {
  return apiRequest('/users', { method: 'POST', body: { public_key: publicKey } });
}

export function requestChallenge() {
  return apiRequest('/generate-challenge');
}

export function submitChallenge(challengeId, signature) {
  return apiRequest('/login', {
    method: 'POST',
    body: { challenge_id: challengeId, signature },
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

export async function signChallenge(challenge, armoredPrivateKey, passphrase) {
  const openpgp = await import('openpgp');
  const privateKey = await openpgp.readPrivateKey({ armoredKey: armoredPrivateKey });
  const signingKey = privateKey.isDecrypted()
    ? privateKey
    : await openpgp.decryptKey({ privateKey, passphrase });
  const message = await openpgp.createMessage({ text: challenge });
  const signature = await openpgp.sign({
    message,
    signingKeys: signingKey,
    detached: true,
    format: 'armored',
  });

  return typeof signature === 'string' ? signature : new TextDecoder().decode(signature);
}

export function fetchCurrentUser(token) {
  return apiRequest('/user', { token });
}

export function logout(token) {
  return apiRequest('/logout', { method: 'DELETE', token });
}
