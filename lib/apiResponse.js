import { NextResponse } from 'next/server';

const JSON_HEADERS = { 'Cache-Control': 'no-store' };

export function ok(data, message = 'Records retrieved successfully') {
  return NextResponse.json({ success: true, message, data }, { headers: JSON_HEADERS });
}

export function badRequest(message) {
  return NextResponse.json({ success: false, message, data: [] }, { status: 400, headers: JSON_HEADERS });
}

export function fail(err) {
  const status = err && err.status ? err.status : 500;
  // Never leak internal details or secrets; only pass through messages we wrote ourselves.
  const message = status >= 500 && status !== 504 && status !== 502
    ? 'Unable to retrieve records'
    : (err && err.message) || 'Unable to retrieve records';
  return NextResponse.json({ success: false, message, data: [] }, { status, headers: JSON_HEADERS });
}

export function wantsRefresh(req) {
  return new URL(req.url).searchParams.get('refresh') === '1';
}

export function cleanParam(req, name, maxLength = 120) {
  const value = new URL(req.url).searchParams.get(name);
  if (value === null) return null;
  const trimmed = value.trim();
  if (!trimmed || trimmed.length > maxLength) return null;
  return trimmed;
}
