import assert from 'node:assert/strict';
import test from 'node:test';
import { postgresPoolConfig } from '../src/server/db/config';

test('custom CA survives pg URL options and keeps hostname/certificate checks enabled', () => {
  const config = postgresPoolConfig('postgresql://game:secret@db.example/game?sslmode=require&application_name=guild', 'CA\\nTEXT');
  assert.deepEqual(config.ssl, { ca: 'CA\nTEXT', rejectUnauthorized: true });
  const url = new URL(config.connectionString!);
  assert.equal(url.searchParams.has('sslmode'), false);
  assert.equal(url.searchParams.get('application_name'), 'guild');
  assert.equal(config.max, 5);
  assert.equal(config.connectionTimeoutMillis, 10_000);
});

test('Supabase direct and pooler URLs cannot downgrade TLS', () => {
  for (const host of ['db.example.supabase.co', 'aws-0-example.pooler.supabase.com']) {
    const config = postgresPoolConfig(`postgresql://game:secret@${host}/postgres`);
    assert.equal(new URL(config.connectionString!).searchParams.get('sslmode'), 'verify-full');
    for (const mode of ['disable', 'prefer', 'allow', 'no-verify', 'verify-ca']) {
      assert.throws(() => postgresPoolConfig(`postgresql://game:secret@${host}/postgres?sslmode=${mode}`));
    }
  }
  assert.throws(() => postgresPoolConfig('postgresql://game:secret@localhost/game?sslmode=disable', 'CA'));
  assert.throws(() => postgresPoolConfig('postgresql://game:secret@localhost/game?sslrootcert=other.crt', 'CA'));
});

test('local PostgreSQL remains supported and invalid URLs do not reveal credentials', () => {
  const local = 'postgresql://game:secret@localhost/game';
  const config = postgresPoolConfig(local);
  assert.equal(config.connectionString, local);
  assert.equal(config.ssl, undefined);
  assert.throws(() => postgresPoolConfig('invalid://secret'), { message: 'DATABASE_URL must be a valid PostgreSQL connection string.' });
});
