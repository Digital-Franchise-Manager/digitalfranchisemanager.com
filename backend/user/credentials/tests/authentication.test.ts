import { test } from 'node:test';
import assert from 'node:assert/strict';
import { passwordError, passwordPolicy, registrationError, validCode, emailValid, profileError, profileFromMetadata, type Registration } from '../security/validation.ts';
test('eight characters and one number OR special character', () => {
  for (const p of ['Password1', 'Password!', 'Password1!', '12345678', 'aaaaaaa!']) assert.equal(passwordError(p,p), '');
  for (const p of ['Password','Pass123','abcdefg!'.slice(0,7),'abcdefgh','        ']) assert.notEqual(passwordError(p,p), '');
  assert.equal(passwordPolicy('aaaaaaa ').character,false);
});
test('confirmation must match without trimming', () => {
  assert.notEqual(passwordError('Password1','Password1 '),'');
});
test('all six registration fields required; postcode stays a string', () => {
  const valid: Registration = {firstName:'Sam',lastName:'Example',email:'sam@example.com',password:'Password1',confirmation:'Password1',postcode:'0800'};
  assert.equal(registrationError(valid),'');
  for (const key of Object.keys(valid) as (keyof Registration)[]) assert.notEqual(registrationError({...valid,[key]:''}),'');
  assert.notEqual(registrationError({...valid,postcode:'   '}),'');
  assert.equal(valid.postcode,'0800');
});
test('email and MFA code format', () => {
  assert.ok(emailValid('sam@example.com'));
  assert.ok(!emailValid('sam@'));
  assert.ok(validCode('012345'));
  assert.ok(!validCode('12345'));
  assert.ok(!validCode('12a456'));
});

test('profile completion requires all three nonblank fields', () => {
  const input = { firstName: 'Sam', lastName: 'Example', postcode: '0800' };
  assert.equal(profileError(input), '');
  for (const key of Object.keys(input) as (keyof typeof input)[]) {
    assert.notEqual(profileError({ ...input, [key]: '' }), '');
    assert.notEqual(profileError({ ...input, [key]: '   ' }), '');
  }
  assert.notEqual(profileError({ ...input, firstName: 'a'.repeat(101) }), '');
  assert.notEqual(profileError({ ...input, postcode: '1'.repeat(21) }), '');
});
test('profile metadata is type checked and preserves leading zeros', () => {
  assert.deepEqual(profileFromMetadata({ first_name: ' Sam ', last_name: 'Example', postcode: '0800' }), { firstName: 'Sam', lastName: 'Example', postcode: '0800' });
  assert.notEqual(profileError(profileFromMetadata({ first_name: 'Sam', last_name: 'Example', postcode: 800 })), '');
  assert.notEqual(profileError(profileFromMetadata({ given_name: 'Sam', family_name: 'Example' })), '');
});
