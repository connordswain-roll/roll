import axios from 'axios';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
export const API_BASE = `${BACKEND_URL}/api`;
export const WS_BASE = BACKEND_URL.replace(/^http/, 'ws');

const api = axios.create({
  baseURL: API_BASE,
  withCredentials: true,
});

api.interceptors.request.use((cfg) => {
  const token = localStorage.getItem('jwt');
  if (token && cfg.headers) {
    cfg.headers.Authorization = `Bearer ${token}`;
  }
  return cfg;
});

api.interceptors.response.use(
  (r) => r,
  (err) => {
    if (err?.response?.status === 401) {
      // Will be handled by AuthContext
    }
    return Promise.reject(err);
  }
);

export const auth = {
  register: (data) => api.post('/auth/register', data),
  login: (data) => api.post('/auth/login', data),
  me: () => api.get('/auth/me'),
  logout: () => api.post('/auth/logout'),
  googleSession: (session_id) => api.post('/auth/google/session', { session_id }),
};

export const campaigns = {
  list: () => api.get('/campaigns'),
  create: (data) => api.post('/campaigns', data),
  get: (id) => api.get(`/campaigns/${id}`),
  delete: (id) => api.delete(`/campaigns/${id}`),
  join: (data) => api.post('/campaigns/join', data),
  members: (id) => api.get(`/campaigns/${id}/members`),
  updateMemberRole: (id, userId, role) =>
    api.put(`/campaigns/${id}/members/${userId}/role`, { role }),
  removeMember: (id, userId) => api.delete(`/campaigns/${id}/members/${userId}`),
};

export const sessions = {
  list: (campaignId) => api.get(`/campaigns/${campaignId}/sessions`),
  create: (campaignId, data) =>
    api.post(`/campaigns/${campaignId}/sessions`, data),
  get: (id) => api.get(`/sessions/${id}`),
  setStatus: (id, status) => api.put(`/sessions/${id}/status`, { status }),
  setPinned: (id, pinned_monster_slugs, pinned_npc_ids) =>
    api.put(`/sessions/${id}/pinned`, { pinned_monster_slugs, pinned_npc_ids }),
};

export const characters = {
  listByCampaign: (campaignId) => api.get(`/campaigns/${campaignId}/characters`),
  listMine: () => api.get('/characters/mine'),
  create: (data) => api.post('/characters', data),
  get: (id) => api.get(`/characters/${id}`),
  update: (id, data) => api.put(`/characters/${id}`, data),
  delete: (id) => api.delete(`/characters/${id}`),
  longRest: (id) => api.post(`/characters/${id}/long-rest`),
  prepared: (id) => api.get(`/characters/${id}/prepared-spells`),
  addPrepared: (id, slug) =>
    api.post(`/characters/${id}/prepared-spells/${slug}`),
  removePrepared: (id, slug) =>
    api.delete(`/characters/${id}/prepared-spells/${slug}`),
  inventory: (id) => api.get(`/characters/${id}/inventory`),
  addInventory: (id, item) => api.post(`/characters/${id}/inventory`, item),
  toggleEquip: (itemId, equipped) =>
    api.put(`/inventory/${itemId}/equip?equipped=${equipped}`),
  deleteInventory: (itemId) => api.delete(`/inventory/${itemId}`),
};

export const srd = {
  spells: (params) => api.get('/spells', { params }),
  spell: (slug) => api.get(`/spells/${slug}`),
  monsters: (params) => api.get('/monsters', { params }),
  monster: (slug) => api.get(`/monsters/${slug}`),
};

export const npcs = {
  list: (campaignId) => api.get(`/campaigns/${campaignId}/npcs`),
  generate: (campaignId, data) =>
    api.post(`/campaigns/${campaignId}/npcs/generate`, data),
  get: (id) => api.get(`/npcs/${id}`),
  delete: (id) => api.delete(`/npcs/${id}`),
  pin: (id, pinned) => api.put(`/npcs/${id}/pin?pinned=${pinned}`),
};

export const combat = {
  encounters: (sessionId) => api.get(`/sessions/${sessionId}/encounters`),
  createEncounter: (sessionId, data) =>
    api.post(`/sessions/${sessionId}/encounters`, data),
  getEncounter: (id) => api.get(`/encounters/${id}`),
  deleteEncounter: (id) => api.delete(`/encounters/${id}`),
  startEncounter: (id) => api.put(`/encounters/${id}/start`),
  nextTurn: (id) => api.put(`/encounters/${id}/next-turn`),
  endEncounter: (id) => api.put(`/encounters/${id}/end`),
  autoRoll: (id) => api.post(`/encounters/${id}/auto-roll-monsters`),
  combatants: (id) => api.get(`/encounters/${id}/combatants`),
  addCombatant: (id, data) => api.post(`/encounters/${id}/combatants`, data),
  updateCombatant: (id, data) => api.put(`/combatants/${id}`, data),
  deleteCombatant: (id) => api.delete(`/combatants/${id}`),
  changeHp: (id, delta, damage_type = null) =>
    api.put(`/combatants/${id}/hp`, { delta, damage_type }),
  deathSave: (id, roll) =>
    api.put(`/combatants/${id}/death-save`, { roll }),
};

export const loot = {
  list: (sessionId) => api.get(`/sessions/${sessionId}/loot`),
  add: (sessionId, data) => api.post(`/sessions/${sessionId}/loot`, data),
  addSlash: (sessionId, command) =>
    api.post(`/sessions/${sessionId}/loot/slash`, { command }),
  claim: (id, characterId) =>
    api.put(`/loot/${id}/claim`, { character_id: characterId }),
  unclaim: (id) => api.put(`/loot/${id}/unclaim`),
  delete: (id) => api.delete(`/loot/${id}`),
};

export default api;
