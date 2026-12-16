export type Customer = { id: string; name: string; email: string };
export type Appointment = {
  id: string;
  service: string;
  date: string;
  time: string;
  vehicle: string;
  address: string;
  status: 'upcoming' | 'completed';
};

const TOKEN_KEY = 'carvio-token';

export function getToken() {
  return localStorage.getItem(TOKEN_KEY);
}

export function saveToken(token: string) {
  localStorage.setItem(TOKEN_KEY, token);
}

export function clearToken() {
  localStorage.removeItem(TOKEN_KEY);
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = getToken();
  const response = await fetch(`/api${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...options.headers,
    },
  });
  const body = await response.json() as T & { error?: string };
  if (!response.ok) throw new Error(body.error || 'The request could not be completed.');
  return body;
}

export const api = {
  login: (email: string, password: string) => request<{ customer: Customer; token: string }>('/auth/login', {
    method: 'POST', body: JSON.stringify({ email, password }),
  }),
  register: (name: string, email: string, password: string) => request<{ customer: Customer; token: string }>('/auth/register', {
    method: 'POST', body: JSON.stringify({ name, email, password }),
  }),
  me: () => request<{ customer: Customer }>('/auth/me'),
  appointments: () => request<{ appointments: Appointment[] }>('/appointments'),
  createAppointment: (appointment: Pick<Appointment, 'service' | 'date' | 'time' | 'vehicle' | 'address'>) =>
    request<{ appointment: Appointment }>('/appointments', { method: 'POST', body: JSON.stringify(appointment) }),
};
