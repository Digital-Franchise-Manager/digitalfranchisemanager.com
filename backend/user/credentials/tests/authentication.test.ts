import { test } from 'node:test';
import assert from 'node:assert/strict';
import { passwordError, passwordPolicy, registrationError, validCode, emailValid, profileError, profileFromMetadata, type Registration } from '../security/validation.ts';
test('eight characters and all four required character classes', () => {
  for (const p of ['Password1!', 'Abcdef1@', 'Abcdef1~', 'Abcdef1\\']) assert.equal(passwordError(p,p), '');
  for (const p of ['Password1','Password!','password1!','PASSWORD1!','Pass1!','12345678','abcdefgh','Abcdef1 ','Abcdef1🙂','        ']) assert.notEqual(passwordError(p,p), '');
  assert.deepEqual(passwordPolicy('Abcdef1!'), {length:true,lowercase:true,uppercase:true,digit:true,symbol:true});
  assert.equal(passwordPolicy('Abcdef1 ').symbol,false);
});
test('confirmation must match without trimming', () => {
  assert.notEqual(passwordError('Password1!','Password1! '),'');
});
test('all six registration fields required; postcode stays a string', () => {
  const valid: Registration = {firstName:'Sam',lastName:'Example',email:'sam@example.com',password:'Password1!',confirmation:'Password1!',postcode:'0800'};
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

import { identityError, coloursError, mobileNumber, logoStyles } from '../security/validation.ts';
test('franchise abbreviation and names require valid values',()=>{
  assert.equal(identityError({primary_name:'Campbelltown',secondary_name:'Ghost',abbreviation:'CBG'}),'');
  assert.notEqual(identityError({primary_name:'',secondary_name:'Ghost',abbreviation:'CBG'}),'');
  assert.notEqual(identityError({primary_name:'Sydney',secondary_name:'Ghost',abbreviation:'AB12'}),'');
  assert.notEqual(identityError({primary_name:'Sydney',secondary_name:'Ghost',abbreviation:'ABCDE'}),'');
});
test('two different mandatory colours and optional colours',()=>{
  assert.equal(coloursError({primary_colour:'#00FF00',secondary_colour:'#112233',tertiary_colour:null,accent_colour:null}),'');
  assert.notEqual(coloursError({primary_colour:'#00ff00',secondary_colour:'#00FF00',tertiary_colour:null,accent_colour:null}),'');
  assert.notEqual(coloursError({primary_colour:'#112233',secondary_colour:'#223344',tertiary_colour:'red',accent_colour:null}),'');
});
test('SMS numbers are normalized without making mobile mandatory',()=>{
  assert.equal(mobileNumber('0412 345 678'),'+61412345678');
  assert.equal(mobileNumber('+64 21 123 4567'),'+64211234567');
  assert.equal(mobileNumber('123'),'');
});
test('only approved logo styles are exposed',()=>assert.deepEqual([...logoStyles],['modern-sporting','traditional-crest','minimalist']));
