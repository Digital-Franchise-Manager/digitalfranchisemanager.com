import { franchiseCatalog, itemByKey, rankForExperience, rankDefinitions, type FranchiseRank } from './catalog.ts';

export type HoldingStatus='under_construction'|'operational'|'suspended';
export type Holding={itemKey:string;level:number;status:HoldingStatus;operationalAt:string|null};
export type FranchiseManagementState={experience:number;rank:FranchiseRank;balanceMinor:number;holdings:Holding[]};
export type PurchaseDecision={allowed:boolean;reason?:string;priceMinor?:number};

export function validateManagementState(state:FranchiseManagementState):void {
  if(!Number.isSafeInteger(state.experience)||state.experience<0)throw new RangeError('Invalid franchise experience.');
  if(!Number.isSafeInteger(state.balanceMinor))throw new RangeError('Invalid franchise balance.');
  if(state.rank!==rankForExperience(state.experience))throw new Error('Franchise rank does not match experience.');
  const seen=new Set<string>();
  for(const holding of state.holdings){
    const item=itemByKey(holding.itemKey);
    if(!item||seen.has(holding.itemKey)||!Number.isInteger(holding.level)||holding.level<1||holding.level>item.maxLevel)throw new Error('Invalid franchise holding.');
    if(!['under_construction','operational','suspended'].includes(holding.status))throw new Error('Invalid holding status.');
    seen.add(holding.itemKey);
  }
}
export function canPurchase(state:FranchiseManagementState,itemKey:string):PurchaseDecision {
  validateManagementState(state);
  const item=itemByKey(itemKey);
  if(!item)return {allowed:false,reason:'Unknown franchise item.'};
  if(state.rank<item.requiredRank)return {allowed:false,reason:'Your franchise rank has not unlocked this item.'};
  if(state.holdings.some(h=>h.itemKey===itemKey))return {allowed:false,reason:'Your franchise already owns this item.'};
  for(const prerequisite of item.prerequisites)if(!state.holdings.some(h=>h.itemKey===prerequisite&&h.status==='operational'))return {allowed:false,reason:'Complete the required infrastructure first.'};
  if(state.balanceMinor<item.purchasePriceMinor)return {allowed:false,reason:'Insufficient franchise funds.'};
  return {allowed:true,priceMinor:item.purchasePriceMinor};
}
export function weeklyOperatingSummary(holdings:Holding[]) {
  let incomeMinor=0,expenseMinor=0;
  for(const holding of holdings){
    if(holding.status!=='operational')continue;
    const item=itemByKey(holding.itemKey);
    if(!item)continue;
    incomeMinor+=item.weeklyIncomeMinor*holding.level;
    expenseMinor+=item.weeklyExpenseMinor*holding.level;
  }
  return {incomeMinor,expenseMinor,netMinor:incomeMinor-expenseMinor};
}
export function experienceProgress(xp:number) {
  const rank=rankForExperience(xp);
  const current=rankDefinitions.find(x=>x.level===rank)!;
  const next=rankDefinitions.find(x=>x.level===rank+1);
  return {rank,currentRankName:current.name,nextRankName:next?.name??null,currentThreshold:current.requiredXp,nextThreshold:next?.requiredXp??null,xpToNext:next?Math.max(0,next.requiredXp-xp):0,progressPercent:next?Math.min(100,Math.max(0,((xp-current.requiredXp)/(next.requiredXp-current.requiredXp))*100)):100};
}
export function formatAud(minor:number) {
  if(!Number.isSafeInteger(minor))throw new RangeError('Money must use integer minor units.');
  return new Intl.NumberFormat('en-AU',{style:'currency',currency:'AUD'}).format(minor/100);
}
export function buildCatalogueView(rank:FranchiseRank,holdings:Holding[],balanceMinor:number) {
  const owned=new Map(holdings.map(h=>[h.itemKey,h]));
  return franchiseCatalog.map(item=>{
    const holding=owned.get(item.key);
    const missing=item.prerequisites.some(key=>!holdings.some(h=>h.itemKey===key&&h.status==='operational'));
    const locked=rank<item.requiredRank;
    return {item,holding,available:!holding&&!locked&&!missing&&balanceMinor>=item.purchasePriceMinor,locked,missingPrerequisite:missing};
  });
}
