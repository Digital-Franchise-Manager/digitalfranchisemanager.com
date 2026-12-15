// Browser review aids cannot approve official branding or supply trusted fingerprints.
export const reviewCriteria=['Mascot recognition and anatomy','Palette accuracy','Crest symmetry and composition','Legible exact wording','Distinctive original design','Professional illustration quality'] as const;
export type VisualReview=Record<typeof reviewCriteria[number],boolean>;
export function reviewPass(v:VisualReview){return reviewCriteria.every(k=>v[k]===true);}
export function canApproveFinal(trustedServerApproved:boolean,packageComplete:boolean){return trustedServerApproved===true&&packageComplete===true;}
