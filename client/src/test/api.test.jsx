import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { apiRequest } from '../services/api.js';

describe('API Client Error Handling and Connectivity Tests', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    localStorage.clear();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('handles successful API responses correctly', async () => {
    const mockData = { success: true, data: { user: { id: '123' }, token: 'abc' } };
    global.fetch = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      headers: { get: () => 'application/json' },
      json: async () => mockData,
    });

    const result = await apiRequest('/auth/login', {
      method: 'POST',
      body: { email: 'test@apex.edu', password: 'Password123!' },
    });

    expect(result).toEqual(mockData);
    expect(global.fetch).toHaveBeenCalledTimes(1);
  });

  it('provides a descriptive error message when invalid credentials (401) are provided', async () => {
    global.fetch = vi.fn().mockResolvedValue({
      ok: false,
      status: 401,
      headers: { get: () => 'application/json' },
      json: async () => ({ success: false, message: 'Invalid email or password.' }),
    });

    await expect(
      apiRequest('/auth/login', {
        method: 'POST',
        body: { email: 'wrong@apex.edu', password: 'wrong' },
      })
    ).rejects.toThrow('Invalid email or password.');
  });

  it('falls back to clear 401 message when server returns empty error message', async () => {
    global.fetch = vi.fn().mockResolvedValue({
      ok: false,
      status: 401,
      headers: { get: () => 'application/json' },
      json: async () => ({}),
    });

    await expect(
      apiRequest('/auth/login', {
        method: 'POST',
        body: { email: 'user@apex.edu', password: 'bad' },
      })
    ).rejects.toThrow('Invalid email or password. Please verify your credentials.');
  });

  it('formats field validation errors when present in 400 response', async () => {
    global.fetch = vi.fn().mockResolvedValue({
      ok: false,
      status: 400,
      headers: { get: () => 'application/json' },
      json: async () => ({
        success: false,
        errors: [{ field: 'email', message: 'Valid college email required' }],
      }),
    });

    await expect(
      apiRequest('/auth/login', {
        method: 'POST',
        body: { email: 'bademail', password: '123' },
      })
    ).rejects.toThrow('Valid college email required');
  });

  it('handles network failure (backend unreachable) gracefully without generic "API request failed"', async () => {
    global.fetch = vi.fn().mockRejectedValue(new TypeError('Failed to fetch'));

    await expect(
      apiRequest('/auth/login', {
        method: 'POST',
        body: { email: 'test@apex.edu', password: 'Password123!' },
      })
    ).rejects.toThrow(
      'Unable to connect to the SkillSwap server. Please verify your network connection or ensure the backend server is running.'
    );
  });

  it('handles server 500/502/504 errors with descriptive user-facing explanations', async () => {
    global.fetch = vi.fn().mockResolvedValue({
      ok: false,
      status: 502,
      headers: { get: () => 'text/html' },
      json: async () => {
        throw new Error('Not JSON');
      },
    });

    await expect(
      apiRequest('/auth/login', {
        method: 'POST',
        body: { email: 'test@apex.edu', password: 'Password123!' },
      })
    ).rejects.toThrow(
      'SkillSwap backend service is temporarily unavailable. Please retry in a moment.'
    );
  });
});
