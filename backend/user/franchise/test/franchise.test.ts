import {test} from 'node:test';
import assert from 'node:assert/strict';
import { identityError, coloursError, logoStyles } from '../security/validation.ts';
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
test('only approved logo styles are exposed',()=>assert.deepEqual([...logoStyles],['modern-sporting','traditional-crest','minimalist']));

import { decodePng,renderPng,fingerprints,artworkQuality,packageDimensions,buildPrompt,onRequest,isConfigured } from '../functions/api/logo.ts';

test('preview and production use only the authorised DFM Supabase project',()=>{
  const shared={DFM_SUPABASE_URL:'https://cohwbhtgqsyofvnhkqby.supabase.co',DFM_SUPABASE_PUBLISHABLE_KEY:'sb_publishable_test',DFM_SUPABASE_SECRET_KEY:'sb_secret_test'};
  assert.equal(isConfigured({...shared,DFM_ENVIRONMENT:'preview'}),true);
  assert.equal(isConfigured({...shared,DFM_ENVIRONMENT:'production'}),true);
  assert.equal(isConfigured({...shared,DFM_ENVIRONMENT:'preview',DFM_SUPABASE_URL:'https://wrong-project.supabase.co'}),false);
  assert.equal(isConfigured({...shared,DFM_ENVIRONMENT:'staging'}),false);
  assert.equal(isConfigured({...shared,DFM_ENVIRONMENT:'preview',DFM_SUPABASE_SECRET_KEY:'invalid'}),false);
});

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
  assert.match(prompt,/Coastal/);assert.match(prompt,/Krakens/);assert.match(prompt,/#00FFFF/);assert.match(prompt,/EXACT spelling/);assert.match(prompt,/No generic clipart/);assert.match(prompt,/uniform pure-white background/);
});

import {nextFranchiseStep,type Franchise} from '../services/franchise_service.ts';
import {paths} from '../../credentials/security/auth_guard.ts';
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

import {defaultBrief,validBrief,normalizeBrief,remainingImages,maxImages,logoTypes,letteringTypes,crestShapes} from '../services/design_questionnaire.ts';
import {designPlans,mascotLayers,buildSportsFlux2Prompt} from '../services/logo_design_engine.ts';
import {crestPath,wording} from '../services/logo_compositor.ts';
import {canApproveFinal} from '../services/logo_quality_controller.ts';
test('seven logo directions and conditional lettermark choices',()=>{
 const b=defaultBrief('Dolphin jumping out of a wave');
 assert.deepEqual([...logoTypes],['mascot','mascot-typography','lettermark-numerical','geographical','minimalist','crested','dynamic']);
 assert.deepEqual([...letteringTypes],['initials','numerical','abbreviation']);
 assert.equal(validBrief(b),true);
 assert.equal(validBrief(normalizeBrief({...b,logo_type:'crested'})),true);
 assert.equal(validBrief(normalizeBrief({...b,logo_type:'lettermark-numerical',lettering_type:'numerical'})),true);
 assert.equal(validBrief(normalizeBrief({...b,logo_type:'lettermark-numerical',lettering_type:null})),true);
 assert.equal(validBrief(normalizeBrief({...b,logo_type:'geographical'})),true);
 assert.equal(validBrief({...b,mascot:''}),false);
 assert.equal(validBrief(normalizeBrief({...b,logo_type:'crested',crest_shape:'flat-top'})),true);
});
test('crest selector supports requested top profiles and common silhouettes',()=>{
 assert.ok(crestShapes.includes('flat-top'));assert.ok(crestShapes.includes('round-top'));assert.ok(crestShapes.includes('round-cutout-top-corners'));
 const f={primary_name:'Biripi',secondary_name:'Dolphins',abbreviation:'BDOL',primary_colour:'#00E5FF',secondary_colour:'#FF007F',tertiary_colour:'#C0C0C0',accent_colour:'#000000'};
 const b=normalizeBrief({...defaultBrief('Dolphin'),logo_type:'crested',crest_shape:'round-cutout-top-corners'});
 assert.ok(crestPath(b,0));assert.equal(crestPath(normalizeBrief({...b,logo_type:'mascot'}),0),null);
 assert.equal(crestPath(b,0),crestPath(b,2));
});
test('three maximum and no fourth retry',()=>{assert.equal(maxImages,3);assert.deepEqual([0,1,2,3,4].map(remainingImages),[3,2,1,0,0]);});
test('logo modes produce appropriate wording and retain mascot planning',()=>{
 const f={primary_name:'Biripi',secondary_name:'Dolphins',abbreviation:'BDOL',primary_colour:'#00E5FF',secondary_colour:'#FF007F',tertiary_colour:'#C0C0C0',accent_colour:'#000000'};
 const b={...defaultBrief('Fierce bottlenose dolphin'),extra_wording:'EST.2019'};
 const plans=designPlans(f,b);assert.equal(new Set(plans.map(p=>p.angle)).size,3);assert.ok(mascotLayers(f,b,0).length>5);
 assert.doesNotThrow(()=>designPlans({...f,secondary_name:'Tigers'},{...b,mascot:'Tiger'}));
 assert.deepEqual(wording(f,normalizeBrief({...b,logo_type:'mascot-typography'})),['Biripi','Dolphins','EST.2019']);
 assert.deepEqual(wording(f,normalizeBrief({...b,logo_type:'lettermark-numerical',lettering_type:'abbreviation'})),['BDOL','EST.2019']);
 assert.deepEqual(wording(f,normalizeBrief({...b,logo_type:'lettermark-numerical',lettering_type:'initials'})),['BD','EST.2019']);
 assert.equal(crestPath(normalizeBrief(b),0),null);
});
test('FLUX.2 prompt adapts every DFM logo direction and concept variation',()=>{
 const f={primary_name:'Biripi',secondary_name:'Dolphins',abbreviation:'BDOL',primary_colour:'#00E5FF',secondary_colour:'#FF007F',tertiary_colour:'#C0C0C0',accent_colour:'#000000'};
 const mascot=normalizeBrief({...defaultBrief('Fierce bottlenose dolphin'),logo_type:'mascot-typography',direction:'strong aggressive pose'});
 const a=buildSportsFlux2Prompt(f,mascot,0),b=buildSportsFlux2Prompt(f,mascot,1),c=buildSportsFlux2Prompt(f,mascot,2);
 assert.match(a,/Biripi/);assert.match(a,/Dolphins/);assert.match(a,/#00E5FF/);assert.match(a,/Fierce bottlenose dolphin/);
 assert.notEqual(a,b);assert.notEqual(b,c);
 const crest=normalizeBrief({...defaultBrief(''),logo_type:'crested',crest_shape:'diamond'});
 assert.match(buildSportsFlux2Prompt(f,crest),/diamond/);
 const mark=normalizeBrief({...defaultBrief(''),logo_type:'lettermark-numerical',lettering_type:'initials'});
 assert.match(buildSportsFlux2Prompt(f,mark),/BD/);
 const minimal=normalizeBrief({...defaultBrief(''),logo_type:'minimalist'});
 assert.match(buildSportsFlux2Prompt(f,minimal),/Do not include words/);
});
test('browser previews cannot authorize official branding',()=>{assert.equal(canApproveFinal(false,true),false);assert.equal(canApproveFinal(true,false),false);});
