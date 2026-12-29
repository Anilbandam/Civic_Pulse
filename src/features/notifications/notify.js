import { api } from '../../services/api';
import { uid } from '../../utils';

// Creates an in-app notification, respecting the recipient's preferences.
export async function notify(userId, complaintId, message, kind = 'status') {
  try {
    const user = await api.get(`/users/${userId}`);
    if (user.prefs?.[kind] === false) return;
    await api.post('/notifications', {
      id: uid(), userId, complaintId, message, read: false, createdAt: new Date().toISOString(),
    });
  } catch {
    // a missing recipient must never break the main action
  }
}

export async function notifyOfficer(officerId, complaintId, message) {
  const users = await api.get(`/users?officerId=${officerId}`).catch(() => []);
  await Promise.all(users.map((u) => notify(u.id, complaintId, message)));
}
