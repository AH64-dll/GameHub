import axiosClient from './axiosClient';

export async function getProfileByUsername(username) {
  const { data } = await axiosClient.get(`/profile/${username}`);
  return data;
}

export async function updateProfile(profileData) {
  const { data } = await axiosClient.put('/profile', profileData);
  return data;
}

export async function updateTheme(theme) {
  await axiosClient.put('/profile/theme', { themePreference: theme });
}
