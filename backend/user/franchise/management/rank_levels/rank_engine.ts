import { assertNonNegativeInteger, type FranchiseId, type RecordId } from "../shared/types.ts";
export type RankDefinition = { level: number; name: string; xpRequired: number; unlockKeys: string[] };
export type RankProgress = { franchiseId: FranchiseId; experience: number; currentLevel: number };
export function validateRankDefinitions(definitions: RankDefinition[]): void {
  if (!definitions.length) throw new Error("At least one rank is required.");
  const sorted = [...definitions].sort((a,b)=>a.level-b.level);
  sorted.forEach((rank,index)=>{
    assertNonNegativeInteger(rank.level,"rank level");
    assertNonNegativeInteger(rank.xpRequired,"rank experience");
    if (rank.level !== index + 1) throw new Error("Rank levels must be consecutive and start at 1.");
    if (!rank.name.trim() || rank.name.length > 80) throw new Error("Rank name is invalid.");
    if (index === 0 && rank.xpRequired !== 0) throw new Error("Level 1 must require zero experience.");
    if (index > 0 && rank.xpRequired <= sorted[index-1].xpRequired) throw new Error("Experience requirements must increase.");
  });
}
export function resolveRank(experience: number, definitions: RankDefinition[]): RankDefinition {
  assertNonNegativeInteger(experience,"experience");
  validateRankDefinitions(definitions);
  return [...definitions].sort((a,b)=>a.level-b.level).filter(r=>experience>=r.xpRequired).at(-1)!;
}
export function addExperience(progress: RankProgress, amount: number, definitions: RankDefinition[]): RankProgress {
  assertNonNegativeInteger(amount,"experience award");
  const next={...progress,experience:progress.experience+amount};
  if (!Number.isSafeInteger(next.experience)) throw new Error("Experience total exceeds the supported range.");
  next.currentLevel=resolveRank(next.experience,definitions).level;
  return next;
}
export function unlockedKeys(experience:number,definitions:RankDefinition[]):string[]{
  const level=resolveRank(experience,definitions).level;
  return [...new Set(definitions.filter(r=>r.level<=level).flatMap(r=>r.unlockKeys))].sort();
}
export const defaultRankDefinitions:RankDefinition[]=[
 {level:1,name:"Grassroot Start-up Club",xpRequired:0,unlockKeys:["starter_ground","basic_training_facility"]},
 {level:2,name:"Community Club",xpRequired:1000,unlockKeys:["staff_recruitment","facility_upgrade_1"]},
 {level:3,name:"Established Club",xpRequired:3000,unlockKeys:["stadium_upgrade_1","scouting_facility"]},
 {level:4,name:"Regional Club",xpRequired:6500,unlockKeys:["facility_upgrade_2","expanded_staff"]},
 {level:5,name:"Elite Club",xpRequired:12000,unlockKeys:["stadium_upgrade_2","premium_training"]},
];
