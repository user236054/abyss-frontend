import { apiRequest } from './apiClient.js';

const resourceData = (response) => response?.data ?? [];

export async function fetchTopics(signal, { cursor, search } = {}) {
  const query = new URLSearchParams({ per_page: '30' });
  if (cursor) query.set('cursor', cursor);
  if (search) query.set('search', search);
  const response = await apiRequest(`/topics?${query}`, { signal });
  return {
    items: resourceData(response),
    nextCursor: response?.next_cursor ?? null,
  };
}

export async function fetchTopic(id, token, signal) {
  return apiRequest(`/topics/${encodeURIComponent(id)}`, { token, signal });
}

export async function fetchReplies(signal) {
  return resourceData(await apiRequest('/replies', { signal }));
}

export async function fetchProfiles(token, signal) {
  return resourceData(await apiRequest('/profils', { token, signal }));
}

export function createTopic({ title, content, anonymous }, token) {
  return apiRequest('/topics', {
    method: 'POST',
    token,
    body: {
      title,
      content,
      is_anonym: anonymous,
    },
  });
}

export function createReply({ topicId, content, anonymous }, token) {
  return apiRequest('/replies', {
    method: 'POST',
    token,
    body: {
      topic_id: topicId,
      content,
      is_anonyme: anonymous,
    },
  });
}

export function createProfile({ bio, avatar, removeAvatar }, token) {
  const body = new FormData();
  body.set('bio', bio);
  if (avatar) body.set('avatar', avatar);
  if (removeAvatar) body.set('remove_avatar', '1');
  return apiRequest('/profils', { method: 'POST', token, body });
}
