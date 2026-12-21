const encoder = new TextEncoder();
const decoder = new TextDecoder('utf-8', { fatal: true });

function toBase64(bytes) {
  let binary = '';
  bytes.forEach((byte) => {
    binary += String.fromCharCode(byte);
  });
  return btoa(binary);
}

function fromBase64(value) {
  return Uint8Array.from(atob(value), (character) => character.charCodeAt(0));
}

async function deriveKey(passphrase, salt) {
  const material = await crypto.subtle.importKey(
    'raw',
    encoder.encode(passphrase),
    'PBKDF2',
    false,
    ['deriveKey'],
  );
  return crypto.subtle.deriveKey(
    { name: 'PBKDF2', salt, iterations: 310000, hash: 'SHA-256' },
    material,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt'],
  );
}

export async function sealMessage(message, passphrase) {
  if (!message.trim() || !passphrase) {
    throw new Error('Un message et une phrase de scellement sont nécessaires.');
  }

  const salt = crypto.getRandomValues(new Uint8Array(16));
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const key = await deriveKey(passphrase, salt);
  const ciphertext = new Uint8Array(
    await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, encoder.encode(message)),
  );

  return ['HIVEQG-LOCAL-URN', '1', toBase64(salt), toBase64(iv), toBase64(ciphertext)].join('.');
}

export async function openMessage(urn, passphrase) {
  const [prefix, version, encodedSalt, encodedIv, encodedCiphertext, extra] = urn.trim().split('.');
  if (prefix !== 'HIVEQG-LOCAL-URN' || version !== '1' || !encodedCiphertext || extra) {
    throw new Error('Cette urne locale est invalide ou incomplète.');
  }
  if (!passphrase) {
    throw new Error('Saisis la phrase de scellement.');
  }

  const salt = fromBase64(encodedSalt);
  const iv = fromBase64(encodedIv);
  const ciphertext = fromBase64(encodedCiphertext);
  const key = await deriveKey(passphrase, salt);
  const plaintext = await crypto.subtle.decrypt({ name: 'AES-GCM', iv }, key, ciphertext);

  return decoder.decode(plaintext);
}
