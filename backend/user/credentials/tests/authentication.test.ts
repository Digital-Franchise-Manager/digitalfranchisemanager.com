import { test } from 'node:test';
import assert from 'node:assert/strict';
import { passwordError, passwordPolicy, registrationError, validCode, emailValid, type Registration } from '../security/validation.ts';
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
