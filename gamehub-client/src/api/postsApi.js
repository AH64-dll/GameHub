import axiosClient from './axiosClient';

export async function getPosts({ sort, gameId, page = 1, pageSize = 12 } = {}) {
  const params = { sort, page, pageSize };
  if (gameId) params.gameId = gameId;
  const { data } = await axiosClient.get('/posts', { params });
  return data;
}

export async function getPostById(id) {
  const { data } = await axiosClient.get(`/posts/${id}`);
  return data;
}

export async function createPost(postData) {
  const { data } = await axiosClient.post('/posts', postData);
  return data;
}

export async function updatePost(id, postData) {
  const { data } = await axiosClient.put(`/posts/${id}`, postData);
  return data;
}

export async function deletePost(id) {
  await axiosClient.delete(`/posts/${id}`);
}

export async function votePost(id, voteType) {
  const { data } = await axiosClient.post(`/posts/${id}/vote`, { voteType });
  return data;
}
