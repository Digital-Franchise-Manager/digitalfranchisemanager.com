export type FranchiseRank = 1 | 2 | 3 | 4 | 5;
export type CatalogKind = 'stadium' | 'facility' | 'commercial_asset' | 'transport';
export type FacilityKey = 'training_ground' | 'medical_centre' | 'recovery_centre' | 'junior_academy' | 'centre_of_excellence' | 'franchise_head_office' | 'franchise_hq_tower';
export type AssetKey = 'merchandise_store' | 'leagues_club' | 'motel' | 'apartments' | 'team_bus' | 'fan_bus';
export type CatalogItem = {
  key: string;
  name: string;
  kind: CatalogKind;
  category: string;
  requiredRank: FranchiseRank;
  purchasePriceMinor: number;
  weeklyIncomeMinor: number;
  weeklyExpenseMinor: number;
  constructionDays: number;
  maxLevel: number;
  prerequisites: string[];
  description: string;
};

export const rankDefinitions = [
  { level: 1 as const, name: 'Grassroot Start-up Club', requiredXp: 0 },
  { level: 2 as const, name: 'Community Club', requiredXp: 1_000 },
  { level: 3 as const, name: 'Established Club', requiredXp: 3_000 },
  { level: 4 as const, name: 'Regional Club', requiredXp: 6_500 },
  { level: 5 as const, name: 'Elite Club', requiredXp: 12_000 },
] as const;

export const startingBalanceMinor = 10_000_000; // AUD $100,000.00; balancing value, centrally configurable.

export const franchiseCatalog: readonly CatalogItem[] = [
  { key:'field_upgrade', name:'Upgrade Field', kind:'stadium', category:'playing_surface', requiredRank:1, purchasePriceMinor:1_000_000, weeklyIncomeMinor:0, weeklyExpenseMinor:0, constructionDays:2, maxLevel:5, prerequisites:[], description:'Improve the playing surface and field infrastructure.' },
  { key:'seating_upgrade', name:'Upgrade Seating', kind:'stadium', category:'seating', requiredRank:1, purchasePriceMinor:1_500_000, weeklyIncomeMinor:0, weeklyExpenseMinor:0, constructionDays:3, maxLevel:5, prerequisites:[], description:'Increase spectator seating capacity.' },
  { key:'grandstand_upgrade', name:'Upgrade Grandstand', kind:'stadium', category:'grandstand', requiredRank:3, purchasePriceMinor:8_000_000, weeklyIncomeMinor:0, weeklyExpenseMinor:0, constructionDays:7, maxLevel:5, prerequisites:['seating_upgrade'], description:'Develop a permanent grandstand and match-day infrastructure.' },
  { key:'stadium_conversion', name:'Upgrade to Stadium', kind:'stadium', category:'stadium_conversion', requiredRank:4, purchasePriceMinor:25_000_000, weeklyIncomeMinor:0, weeklyExpenseMinor:0, constructionDays:14, maxLevel:5, prerequisites:['grandstand_upgrade'], description:'Convert the home ground into a developed stadium.' },
  { key:'carpark_upgrade', name:'Upgrade Carpark', kind:'transport', category:'parking', requiredRank:1, purchasePriceMinor:1_000_000, weeklyIncomeMinor:0, weeklyExpenseMinor:0, constructionDays:2, maxLevel:5, prerequisites:[], description:'Increase parking capacity and improve vehicle access.' },
  { key:'training_ground', name:'Training Ground', kind:'facility', category:'player_development', requiredRank:2, purchasePriceMinor:6_000_000, weeklyIncomeMinor:0, weeklyExpenseMinor:200_000, constructionDays:5, maxLevel:4, prerequisites:[], description:'Unlock fantasy squad preparation, lineup planning and player performance analysis.' },
  { key:'medical_centre', name:'Medical Centre', kind:'facility', category:'availability', requiredRank:2, purchasePriceMinor:5_000_000, weeklyIncomeMinor:0, weeklyExpenseMinor:180_000, constructionDays:5, maxLevel:4, prerequisites:[], description:'Unlock injury monitoring, medical reports and player availability tracking.' },
  { key:'recovery_centre', name:'Recovery Centre', kind:'facility', category:'recovery', requiredRank:3, purchasePriceMinor:7_500_000, weeklyIncomeMinor:0, weeklyExpenseMinor:220_000, constructionDays:6, maxLevel:4, prerequisites:['medical_centre'], description:'Unlock weekly workload, recovery and squad availability management.' },
  { key:'junior_academy', name:'Junior Academy', kind:'facility', category:'youth_development', requiredRank:3, purchasePriceMinor:9_000_000, weeklyIncomeMinor:0, weeklyExpenseMinor:250_000, constructionDays:7, maxLevel:4, prerequisites:[], description:'Unlock junior franchise prospect pathways and youth development tools.' },
  { key:'centre_of_excellence', name:'Centre of Excellence', kind:'facility', category:'advanced_analysis', requiredRank:4, purchasePriceMinor:18_000_000, weeklyIncomeMinor:0, weeklyExpenseMinor:450_000, constructionDays:10, maxLevel:4, prerequisites:['training_ground','junior_academy'], description:'Unlock advanced player analysis, scouting and development intelligence.' },
  { key:'franchise_head_office', name:'Franchise Head Office', kind:'facility', category:'administration', requiredRank:4, purchasePriceMinor:15_000_000, weeklyIncomeMinor:0, weeklyExpenseMinor:350_000, constructionDays:10, maxLevel:4, prerequisites:[], description:'Unlock central franchise administration and operational management.' },
  { key:'franchise_hq_tower', name:'Franchise HQ Tower', kind:'facility', category:'executive_management', requiredRank:5, purchasePriceMinor:50_000_000, weeklyIncomeMinor:0, weeklyExpenseMinor:900_000, constructionDays:21, maxLevel:4, prerequisites:['franchise_head_office'], description:'Unlock advanced executive reporting and high-level franchise management.' },
  { key:'merchandise_store', name:'Merchandise Store', kind:'commercial_asset', category:'retail', requiredRank:2, purchasePriceMinor:2_500_000, weeklyIncomeMinor:400_000, weeklyExpenseMinor:150_000, constructionDays:4, maxLevel:3, prerequisites:[], description:'Generate franchise income through merchandise sales.' },
  { key:'leagues_club', name:'Pub / Leagues Club', kind:'commercial_asset', category:'hospitality', requiredRank:3, purchasePriceMinor:12_000_000, weeklyIncomeMinor:1_000_000, weeklyExpenseMinor:400_000, constructionDays:10, maxLevel:3, prerequisites:[], description:'Generate hospitality and club revenue.' },
  { key:'motel', name:'Motel / Hotel', kind:'commercial_asset', category:'accommodation', requiredRank:3, purchasePriceMinor:9_000_000, weeklyIncomeMinor:800_000, weeklyExpenseMinor:350_000, constructionDays:9, maxLevel:3, prerequisites:[], description:'Generate accommodation revenue; upgrades represent progression to a hotel.' },
  { key:'apartments', name:'Small Apartments / Apartment Blocks', kind:'commercial_asset', category:'residential', requiredRank:4, purchasePriceMinor:18_000_000, weeklyIncomeMinor:1_200_000, weeklyExpenseMinor:400_000, constructionDays:14, maxLevel:3, prerequisites:[], description:'Generate rental income; upgrades represent larger apartment developments.' },
  { key:'team_bus', name:'Team Bus', kind:'transport', category:'team_transport', requiredRank:2, purchasePriceMinor:4_500_000, weeklyIncomeMinor:0, weeklyExpenseMinor:100_000, constructionDays:2, maxLevel:3, prerequisites:[], description:'Provide franchise team transport.' },
  { key:'fan_bus', name:'Fan Bus', kind:'transport', category:'supporter_transport', requiredRank:3, purchasePriceMinor:6_000_000, weeklyIncomeMinor:0, weeklyExpenseMinor:150_000, constructionDays:2, maxLevel:3, prerequisites:['team_bus'], description:'Provide supporter transport for franchise match days.' },
] as const satisfies readonly CatalogItem[];

export function rankForExperience(xp:number):FranchiseRank {
  if (!Number.isSafeInteger(xp) || xp < 0) throw new RangeError('Experience must be a non-negative safe integer.');
  let rank:FranchiseRank=1;
  for (const definition of rankDefinitions) if (xp >= definition.requiredXp) rank=definition.level;
  return rank;
}
export function itemByKey(key:string):CatalogItem|undefined {
  return franchiseCatalog.find(item=>item.key===key);
}
