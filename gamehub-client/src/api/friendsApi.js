import axiosClient from './axiosClient';

export async function searchUsers(query) {
  const { data } = await axiosClient.get('/users/search', { params: { q: query } });
  return data;
}

export async function getFriends() {
  const { data } = await axiosClient.get('/friends');
  return data;
}

export async function sendFriendRequest(userId) {
  const { data } = await axiosClient.post(`/friends/request/${userId}`);
  return data;
}

export async function acceptFriendRequest(requestId) {
  const { data } = await axiosClient.post(`/friends/accept/${requestId}`);
  return data;
}

export async function rejectFriendRequest(requestId) {
  const { data } = await axiosClient.post(`/friends/reject/${requestId}`);
  return data;
}

export async function cancelFriendRequest(userId) {
  const { data } = await axiosClient.post(`/friends/cancel/${userId}`);
  return data;
}

export async function removeFriend(userId) {
  const { data } = await axiosClient.delete(`/friends/${userId}`);
  return data;
}
