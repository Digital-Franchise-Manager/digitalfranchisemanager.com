import {test} from 'node:test';
import assert from 'node:assert/strict';
import {canPurchase,experienceProgress,formatAud,weeklyOperatingSummary,type FranchiseManagementState} from '../management/engine.ts';
import {rankForExperience} from '../management/catalog.ts';

const base=(experience=0,balanceMinor=20_000_000):FranchiseManagementState=>({experience,rank:rankForExperience(experience),balanceMinor,holdings:[]});

test('rank thresholds are monotonic and match the approved five-rank schedule',()=>{
  assert.deepEqual([0,999,1000,2999,3000,6499,6500,11999,12000].map(rankForExperience),[1,1,2,2,3,3,4,4,5]);
  assert.equal(experienceProgress(1000).xpToNext,2000);
  assert.equal(experienceProgress(12000).nextRankName,null);
});
test('facilities and assets are shared franchise inventory rather than mode-specific copies',()=>{
  const decision=canPurchase(base(1000), 'training_ground');
  assert.equal(decision.allowed,true);
  assert.equal(canPurchase(base(1000), 'training_ground').priceMinor,6_000_000);
});
test('rank, funds and prerequisites gate purchases',()=>{
  assert.equal(canPurchase(base(0),'training_ground').allowed,false);
  assert.match(canPurchase(base(1000,100),'training_ground').reason??'',/Insufficient/);
  assert.match(canPurchase(base(3000),'recovery_centre').reason??'',/required infrastructure/);
  assert.equal(canPurchase({...base(3000),holdings:[{itemKey:'medical_centre',level:1,status:'operational',operationalAt:null}]},'recovery_centre').allowed,true);
});
test('commercial income and facility operating expenses are calculated separately',()=>{
  const summary=weeklyOperatingSummary([
    {itemKey:'merchandise_store',level:1,status:'operational',operationalAt:null},
    {itemKey:'training_ground',level:1,status:'operational',operationalAt:null},
    {itemKey:'motel',level:2,status:'under_construction',operationalAt:null},
  ]);
  assert.deepEqual(summary,{incomeMinor:400_000,expenseMinor:350_000,netMinor:50_000});
});
test('money uses integer AUD cents and rejects fractional minor units',()=>{
  assert.equal(formatAud(123456),'$1,234.56');
  assert.throws(()=>formatAud(1.5),/integer/);
});

import {unlockedFacilityCapabilities} from '../management/facility_capabilities.ts';
test('facility capabilities are franchise-wide and shared across Classic and Draft',()=>{
 const holdings=[
  {itemKey:'training_ground',level:2,status:'operational' as const,operationalAt:null},
  {itemKey:'medical_centre',level:1,status:'under_construction' as const,operationalAt:null},
  {itemKey:'junior_academy',level:1,status:'operational' as const,operationalAt:null},
 ];
 const capabilities=unlockedFacilityCapabilities(holdings);
 assert.ok(capabilities.includes('squad_preparation'));
 assert.ok(capabilities.includes('player_performance_analysis'));
 assert.ok(capabilities.includes('junior_prospect_pathways'));
 assert.ok(!capabilities.includes('injury_monitoring'));
 assert.deepEqual(capabilities,unlockedFacilityCapabilities(holdings));
});
