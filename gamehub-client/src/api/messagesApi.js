import axiosClient from './axiosClient';

export async function getConversations() {
  const { data } = await axiosClient.get('/messages');
  return data;
}

export async function getMessages(userId) {
  const { data } = await axiosClient.get(`/messages/${userId}`);
  return data;
}

export async function sendMessage(userId, content, replyTo) {
  const { data } = await axiosClient.post(`/messages/${userId}`, { content, replyTo: replyTo || null });
  return data;
}

export async function reactToMessage(messageId, emoji) {
  const { data } = await axiosClient.post(`/messages/${messageId}/react`, { emoji });
  return data;
}

export async function setActiveChat(partnerId) {
  await axiosClient.post('/messages/active', { partnerId: partnerId || null });
}
