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

import { decodePng,renderPng,fingerprints,artworkQuality,packageDimensions,buildPrompt,onRequest } from '../functions/api/logo.ts';
test('same-origin logo API rejects anonymous requests and fails closed without bindings',async()=>{
  const denied=await onRequest({request:new Request('https://example.invalid/api/logo',{method:'POST',headers:{'Content-Type':'application/json'},body:'{"action":"generate"}'}),env:{}});
  assert.equal(denied.status,401);
  const disabled=await onRequest({request:new Request('https://example.invalid/api/logo',{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer test'},body:'{"action":"generate"}'}),env:{}});
  assert.equal(disabled.status,503);
});
test('deterministic logo package dimensions and PNG codec',async()=>{
  const pixels=new Uint8Array(16*16*4);
  for(let i=0;i<pixels.length;i+=4){pixels[i]=255;pixels[i+1]=(i/4)%256;pixels[i+3]=255;}
  const original={width:16,height:16,pixels};
  const encoded=await renderPng(original,32,24);
  const again=await renderPng(original,32,24);
  assert.deepEqual(encoded,again);
  const decoded=await decodePng(encoded);
  assert.equal(decoded.width,32);assert.equal(decoded.height,24);
  assert.deepEqual(fingerprints(decoded),fingerprints(await decodePng(again)));
  assert.equal(artworkQuality(decoded),false);
  assert.deepEqual(packageDimensions.map(([n,w,h])=>[n,w,h]),[['main_logo',2048,2048],['banner_logo',3840,2160],['story_logo',2160,3840],['icon_logo',1024,1024]]);
});
test('logo prompts use approved identity, high-quality constraints and no futuristic option',()=>{
  const prompt=buildPrompt({primary_name:'Coastal',secondary_name:'Krakens',abbreviation:'CKR',primary_colour:'#00FFFF',secondary_colour:'#001133',tertiary_colour:null,accent_colour:'#00FF00'},'modern-sporting','');
  assert.match(prompt,/Coastal/);assert.match(prompt,/Krakens/);assert.match(prompt,/#00FFFF/);assert.match(prompt,/EXACT spelling/);assert.match(prompt,/No generic clipart/);
});

import {nextFranchiseStep,type Franchise} from '../services/franchise_service.ts';
import {paths} from '../security/auth_guard.ts';
import {validGroundName,validGroundState,starterLevel} from '../services/home_ground_service.ts';
test('new accounts go straight to identity, never optional MFA setup',()=>{
 assert.equal(nextFranchiseStep(null),paths.identity);
 const f:Franchise={user_id:'test',security_choice:null,identity_revision:'test',approved_logo_id:null,home_ground_selected:false,launched_at:null};
 assert.equal(nextFranchiseStep(f),paths.identity);
 const named={...f,primary_name:'Coastal',secondary_name:'Krakens',abbreviation:'CKR'};
 assert.equal(nextFranchiseStep(named),paths.colours);
 const coloured={...named,primary_colour:'#112233',secondary_colour:'#00FF00'};
 assert.equal(nextFranchiseStep(coloured),paths.logo);
 const branded={...coloured,approved_logo_id:'test'};
 assert.equal(nextFranchiseStep(branded),paths.homeGround);
 assert.equal(nextFranchiseStep({...branded,home_ground_selected:true}),paths.review);
 assert.equal(nextFranchiseStep({...branded,home_ground_selected:true,launched_at:'2026-12-16'}),paths.dashboard);
});
test('exactly three distinct starter ground layouts and valid saved selection',()=>{
 const scene={buildings:0,trees:5,hills:true,water:false,dry:false,houses:true};
 const options=[{slot:1,layout:0,scene},{slot:2,layout:1,scene},{slot:3,layout:2,scene}];
 const state={options,level:1,selected_slot:null,ground_name:null};
 assert.equal(starterLevel,'Level 1 — Grassroot Start-up Club');
 assert.equal(validGroundState(state),true);
 assert.equal(validGroundState({...state,options:options.slice(0,2)}),false);
 assert.equal(validGroundState({...state,level:2}),false);
 assert.equal(validGroundState({...state,options:[options[0],options[0],options[2]]}),false);
 assert.equal(validGroundState({...state,selected_slot:4,ground_name:'Local Oval'}),false);
 assert.equal(validGroundState({...state,selected_slot:2,ground_name:'Local Oval'}),true);
 assert.equal(validGroundName('  '),false);
});
