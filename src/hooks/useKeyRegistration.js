import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { inspectPublicKey, registerUser } from '../services/authApi.js';

export function useKeyRegistration() {
  const navigate = useNavigate();
  const [publicKey, setPublicKey] = useState('');
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState(null);

  function changeKey(value) {
    setPublicKey(value);
    setError('');
  }

  async function submit() {
    if (pending || result) return false;
    setPending(true);
    setError('');
    try {
      const key = publicKey.trim();
      await inspectPublicKey(key);
      const response = await registerUser(key);
      if (!response?.id || response.message !== 'Utilisateur enregistré avec succès') {
        throw new Error('Le serveur n’a pas confirmé la création du compte.');
      }
      setResult(response);
      navigate('/obole', { replace: true, state: { registrationSuccess: true } });
      return true;
    } catch (requestError) {
      setError(requestError.message);
      return false;
    } finally {
      setPending(false);
    }
  }

  return { publicKey, setPublicKey: changeKey, pending, error, result, submit };
}
