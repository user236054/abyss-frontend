import { apiRequest } from './apiClient.js';

const resourceData = (response) => response?.data ?? [];

export async function fetchTopics(signal) {
  return resourceData(await apiRequest('/topics', { signal }));
}

export async function fetchTopic(id, token, signal) {
  return apiRequest(`/topics/${encodeURIComponent(id)}`, { token, signal });
}

export async function fetchReplies(signal) {
  return resourceData(await apiRequest('/replies', { signal }));
}

export async function fetchUsers(signal) {
  return apiRequest('/users', { signal });
}

export async function fetchProfiles(token, signal) {
  return resourceData(await apiRequest('/profils', { token, signal }));
}

export function createTopic({ userId, title, content, anonymous }, token) {
  return apiRequest('/topics', {
    method: 'POST',
    token,
    body: {
      user_id: userId,
      title,
      content,
      is_anonym: anonymous,
    },
  });
}

export function createReply({ topicId, userId, content, anonymous }, token) {
  return apiRequest('/replies', {
    method: 'POST',
    token,
    body: {
      topic_id: topicId,
      user_id: userId,
      content,
      is_anonyme: anonymous,
    },
  });
}

export function createProfile({ userId, bio, avatar }, token) {
  const body = new FormData();
  body.set('user_id', userId);
  body.set('bio', bio);
  if (avatar) body.set('avatar', avatar);
  return apiRequest('/profils', { method: 'POST', token, body });
}
