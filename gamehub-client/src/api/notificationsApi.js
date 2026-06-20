import axiosClient from './axiosClient';

export async function getNotifications() {
  const { data } = await axiosClient.get('/notifications');
  return data;
}

export async function getUnreadCount() {
  const { data } = await axiosClient.get('/notifications/unread-count');
  return data.count;
}

export async function markAsRead(notificationId) {
  const { data } = await axiosClient.post(`/notifications/read/${notificationId}`);
  return data;
}

export async function markAllAsRead() {
  const { data } = await axiosClient.post('/notifications/read-all');
  return data;
}
