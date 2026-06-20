import axiosClient from './axiosClient';

export async function getCommentsByPost(postId) {
  const { data } = await axiosClient.get(`/posts/${postId}/comments`);
  return data;
}

export async function addComment(commentData) {
  const { data } = await axiosClient.post('/comments', commentData);
  return data;
}

export async function deleteComment(id) {
  await axiosClient.delete(`/comments/${id}`);
}

export async function voteComment(id, voteType) {
  const { data } = await axiosClient.post(`/comments/${id}/vote`, { voteType });
  return data;
}
