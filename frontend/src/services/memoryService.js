import { api } from './api.js';

export async function getHome() {
  const { data } = await api.get('/home');
  return data;
}

export async function getTimeline() {
  const { data } = await api.get('/timeline');
  return data;
}
