import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { randomUUID } from 'node:crypto';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { JSONFilePreset } from 'lowdb/node';

const here = path.dirname(fileURLToPath(import.meta.url));
const databasePath = process.env.CARVIO_DB_PATH || path.join(here, 'data.json');
const db = await JSONFilePreset(databasePath, { customers: [], appointments: [] });
const app = express();
const port = Number(process.env.API_PORT || 3001);
const jwtSecret = process.env.JWT_SECRET || 'local-development-secret-change-before-deploying';
let writeQueue = Promise.resolve();

app.use(cors({ origin: process.env.CLIENT_ORIGIN || 'http://localhost:5173' }));
app.use(express.json({ limit: '20kb' }));

function serializeWrite(operation) {
  const task = writeQueue.then(async () => {
    await db.read();
    const result = await operation();
    await db.write();
    return result;
  });
  writeQueue = task.catch(() => {});
  return task;
}

function issueToken(customer) {
  return jwt.sign({ sub: customer.id, email: customer.email }, jwtSecret, { expiresIn: '7d' });
}

function publicCustomer(customer) {
  return { id: customer.id, name: customer.name, email: customer.email };
}

function requireAuth(req, res, next) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : '';
  if (!token) return res.status(401).json({ error: 'Please log in to continue.' });
  try {
    const payload = jwt.verify(token, jwtSecret);
    req.customerId = payload.sub;
    next();
  } catch {
    return res.status(401).json({ error: 'Your session expired. Please log in again.' });
  }
}

app.get('/api/health', (_req, res) => res.json({ status: 'ok' }));

app.post('/api/auth/register', async (req, res) => {
  const name = typeof req.body.name === 'string' ? req.body.name.trim() : '';
  const email = typeof req.body.email === 'string' ? req.body.email.trim().toLowerCase() : '';
  const password = typeof req.body.password === 'string' ? req.body.password : '';
  if (name.length < 2 || name.length > 80) return res.status(400).json({ error: 'Enter a name between 2 and 80 characters.' });
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return res.status(400).json({ error: 'Enter a valid email address.' });
  if (password.length < 8 || password.length > 128) return res.status(400).json({ error: 'Password must be at least 8 characters.' });

  try {
    const passwordHash = await bcrypt.hash(password, 12);
    const customer = await serializeWrite(() => {
      if (db.data.customers.some((item) => item.email === email)) {
        const error = new Error('An account with this email already exists. Log in instead.');
        error.status = 409;
        throw error;
      }
      const created = { id: randomUUID(), name, email, passwordHash, createdAt: new Date().toISOString() };
      db.data.customers.push(created);
      return created;
    });
    return res.status(201).json({ customer: publicCustomer(customer), token: issueToken(customer) });
  } catch (error) {
    return res.status(error.status || 500).json({ error: error.status ? error.message : 'Could not create your account.' });
  }
});

app.post('/api/auth/login', async (req, res) => {
  const email = typeof req.body.email === 'string' ? req.body.email.trim().toLowerCase() : '';
  const password = typeof req.body.password === 'string' ? req.body.password : '';
  await db.read();
  const customer = db.data.customers.find((item) => item.email === email);
  if (!customer || !(await bcrypt.compare(password, customer.passwordHash))) {
    return res.status(401).json({ error: 'Email or password is incorrect.' });
  }
  return res.json({ customer: publicCustomer(customer), token: issueToken(customer) });
});

app.get('/api/auth/me', requireAuth, async (req, res) => {
  await db.read();
  const customer = db.data.customers.find((item) => item.id === req.customerId);
  if (!customer) return res.status(401).json({ error: 'Account not found. Please log in again.' });
  return res.json({ customer: publicCustomer(customer) });
});

app.get('/api/appointments', requireAuth, async (req, res) => {
  await db.read();
  const today = new Date().toISOString().slice(0, 10);
  const appointments = db.data.appointments
    .filter((item) => item.customerId === req.customerId)
    .map((item) => ({ ...item, status: item.date < today ? 'completed' : 'upcoming' }))
    .sort((a, b) => {
      if (a.status !== b.status) return a.status === 'upcoming' ? -1 : 1;
      return a.status === 'upcoming' ? a.date.localeCompare(b.date) : b.date.localeCompare(a.date);
    });
  return res.json({ appointments });
});

app.post('/api/appointments', requireAuth, async (req, res) => {
  const { service, date, time, vehicle, address } = req.body;
  const allowedServices = ['Signature wash', 'Essential service', 'Expert repairs'];
  if (!allowedServices.includes(service)) return res.status(400).json({ error: 'Choose a valid service.' });
  if (typeof date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(date) || date < new Date().toISOString().slice(0, 10)) {
    return res.status(400).json({ error: 'Choose a valid future appointment date.' });
  }
  if (typeof time !== 'string' || !['9:00 AM', '10:30 AM', '12:00 PM', '1:30 PM', '3:00 PM', '4:30 PM'].includes(time)) {
    return res.status(400).json({ error: 'Choose an available appointment time.' });
  }
  if (typeof vehicle !== 'string' || vehicle.trim().length < 2 || vehicle.trim().length > 100) {
    return res.status(400).json({ error: 'Enter your vehicle make and model.' });
  }
  if (typeof address !== 'string' || address.trim().length < 8 || address.trim().length > 250) {
    return res.status(400).json({ error: 'Enter a complete service address (8–250 characters).' });
  }

  const appointment = await serializeWrite(() => {
    const created = {
      id: `CV-${randomUUID().slice(0, 4).toUpperCase()}`,
      customerId: req.customerId,
      service,
      date,
      time,
      vehicle: vehicle.trim(),
      address: address.trim(),
      status: 'upcoming',
      createdAt: new Date().toISOString(),
    };
    db.data.appointments.push(created);
    return created;
  });
  return res.status(201).json({ appointment });
});

app.use((error, _req, res, _next) => {
  console.error(error);
  return res.status(500).json({ error: 'Something went wrong. Please try again.' });
});

app.listen(port, () => console.log(`Carvio API listening at http://localhost:${port}`));
