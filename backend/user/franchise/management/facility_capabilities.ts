import type { Holding } from './engine.ts';

export type FacilityCapability =
 | 'squad_preparation' | 'lineup_planning' | 'player_performance_analysis' | 'historical_performance_reports'
 | 'injury_monitoring' | 'medical_availability_reports' | 'injury_history_analysis' | 'availability_alerts'
 | 'workload_monitoring' | 'recovery_tracking' | 'squad_availability_trends' | 'recovery_analytics'
 | 'junior_prospect_pathways' | 'junior_development_reports' | 'academy_intake_review' | 'junior_talent_evaluation'
 | 'advanced_player_analysis' | 'scouting_comparisons' | 'recruitment_intelligence' | 'development_analytics'
 | 'franchise_administration' | 'staff_management' | 'finance_reporting' | 'operational_reporting'
 | 'executive_reporting' | 'financial_forecasting' | 'strategic_performance_reporting' | 'portfolio_analytics';

const capabilities:Record<string,readonly FacilityCapability[][]>={
 training_ground:[
  ['squad_preparation','lineup_planning'],
  ['player_performance_analysis'],
  ['historical_performance_reports'],
  ['operational_reporting'],
 ],
 medical_centre:[
  ['injury_monitoring','medical_availability_reports'],
  ['injury_history_analysis'],
  ['availability_alerts'],
  ['operational_reporting'],
 ],
 recovery_centre:[
  ['workload_monitoring','recovery_tracking'],
  ['squad_availability_trends'],
  ['recovery_analytics'],
  ['operational_reporting'],
 ],
 junior_academy:[
  ['junior_prospect_pathways'],
  ['junior_development_reports'],
  ['academy_intake_review'],
  ['junior_talent_evaluation'],
 ],
 centre_of_excellence:[
  ['advanced_player_analysis'],
  ['scouting_comparisons'],
  ['recruitment_intelligence'],
  ['development_analytics'],
 ],
 franchise_head_office:[
  ['franchise_administration','staff_management','finance_reporting'],
  ['operational_reporting'],
  ['strategic_performance_reporting'],
  ['portfolio_analytics'],
 ],
 franchise_hq_tower:[
  ['executive_reporting'],
  ['financial_forecasting'],
  ['strategic_performance_reporting'],
  ['portfolio_analytics'],
 ],
};

/** Shared franchise capabilities: deliberately has no Classic/Draft mode argument. */
export function unlockedFacilityCapabilities(holdings:Holding[]):FacilityCapability[]{
 const unlocked=new Set<FacilityCapability>();
 for(const holding of holdings){
  if(holding.status!=='operational')continue;
  const levels=capabilities[holding.itemKey];
  if(!levels)continue;
  for(const capability of levels.slice(0,holding.level).flat())unlocked.add(capability);
 }
 return [...unlocked].sort();
}
