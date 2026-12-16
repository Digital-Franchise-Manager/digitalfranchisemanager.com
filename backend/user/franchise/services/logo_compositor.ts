import {usesMascot,usesText,type DesignBrief} from './design_questionnaire.ts';
import {mascotLayers,designPlans,type DesignIdentity} from './logo_design_engine.ts';
export const packageDimensions=[['main_logo',2048,2048],['banner_logo',3840,2160],['story_logo',2160,3840],['icon_logo',1024,1024]] as const;
const shapes:Record<string,string>={
 'flat-top':'M120 100 H880 L850 570 Q800 810 500 930 Q200 810 150 570Z',
 'round-top':'M120 500 A380 380 0 0 1 880 500 L850 570 Q800 810 500 930 Q200 810 150 570Z',
 'round-cutout-top-corners':'M120 100 H300 Q360 100 360 180 Q360 250 430 250 H570 Q640 250 640 180 Q640 100 700 100 H880 L850 570 Q800 810 500 930 Q200 810 150 570Z',
 'square-cutout-top-corners':'M120 100 H300 V250 H700 V100 H880 L850 570 Q800 810 500 930 Q200 810 150 570Z',
 'classic-shield':'M128 95 Q500 25 872 95 L850 530 Q810 800 500 930 Q190 800 150 530Z',
 'angular-shield':'M100 100 L500 35 L900 100 L820 650 L500 950 L180 650Z',
 'circular':'M500 65 A435 435 0 1 1 499.99 65Z',
 'diamond':'M500 45 L950 500 L500 955 L50 500Z',
 'hexagonal':'M250 85 H750 L950 500 L750 915 H250 L50 500Z',
 'traditional':'M100 70 Q290 150 500 75 Q710 150 900 70 L865 560 Q780 810 500 935 Q220 810 135 560Z'
};
export function crestPath(b:DesignBrief,index:number){if(!b.crest)return null;const shape=b.crest_shape??'classic-shield';return shapes[shape]??shapes['classic-shield'];}
export function wording(f:DesignIdentity,b:DesignBrief){
 if(b.logo_type==='mascot')return [];
 if(b.logo_type==='lettermark-numerical'){
  const value=b.lettering_type==='numerical'?f.abbreviation:b.lettering_type==='abbreviation'?f.abbreviation:(f.primary_name[0]+f.secondary_name[0]).toUpperCase();
  return [value,b.extra_wording].filter(Boolean);
 }
 return [f.primary_name,f.secondary_name,b.extra_wording].filter(Boolean);
}
function drawWord(ctx:CanvasRenderingContext2D,value:string,y:number,size:number,fill:string,outline:string,family:string){if(!value)return;ctx.font='900 '+size+'px '+family;const ratio=Math.min(1,790/Math.max(1,ctx.measureText(value).width));ctx.save();ctx.translate(500,y);ctx.scale(ratio,1);ctx.textAlign='center';ctx.textBaseline='middle';ctx.lineJoin='round';ctx.strokeStyle=outline;ctx.lineWidth=18;ctx.strokeText(value,0,0);ctx.strokeStyle='#000';ctx.lineWidth=7;ctx.strokeText(value,0,0);ctx.fillStyle=fill;ctx.fillText(value,0,0);ctx.restore();}
export async function composePreview(f:DesignIdentity,b:DesignBrief,index:number){
 const canvas=document.createElement('canvas');canvas.width=1000;canvas.height=1000;const ctx=canvas.getContext('2d')!;const p=f.primary_colour,s=f.secondary_colour,t=f.tertiary_colour??'#FFFFFF',a=f.accent_colour??'#111111';
 const path=crestPath(b,index);if(path){const shape=new Path2D(path);ctx.fillStyle=a;ctx.fill(shape);ctx.lineJoin='round';ctx.strokeStyle=p;ctx.lineWidth=24;ctx.stroke(shape);ctx.strokeStyle=s;ctx.lineWidth=9;ctx.stroke(shape);}
 if(usesMascot(b.logo_type)){const plan=designPlans(f,b)[index];ctx.save();ctx.translate(500,usesText(b.logo_type)?340:500);ctx.rotate(plan.angle*Math.PI/180);const scale=usesText(b.logo_type)?.68:.85;ctx.scale(scale,scale);ctx.translate(-500,-440);ctx.lineJoin='round';ctx.lineCap='round';for(const layer of mascotLayers(f,b,index)){const shape=new Path2D(layer.path);if(layer.fill!=='none'){ctx.fillStyle=layer.fill;ctx.fill(shape);}ctx.strokeStyle=layer.stroke;ctx.lineWidth=14;ctx.stroke(shape);}ctx.restore();}
 const words=wording(f,b);const family=b.typography==='Custom script'?'cursive':b.typography==='Traditional collegiate'?'Georgia, serif':b.typography==='Modern clean'?'Arial, sans-serif':'Impact, Haettenschweiler, Arial Black, sans-serif';
 if(b.logo_type==='lettermark-numerical'){drawWord(ctx,words[0]??'',460,280,p,s,family);if(words[1])drawWord(ctx,words[1],700,62,t,a,family);}
 else if(usesText(b.logo_type)){const withArt=usesMascot(b.logo_type);drawWord(ctx,words[0]??'',withArt?690:380,80,t,p,family);drawWord(ctx,words[1]??'',withArt?800:540,130,p,s,family);if(words[2])drawWord(ctx,words[2],withArt?900:700,44,t,a,'Arial, sans-serif');}
 return canvas;
}
export async function exportPreview(master:HTMLCanvasElement,width:number,height:number):Promise<Blob>{const c=document.createElement('canvas');c.width=width;c.height=height;const ctx=c.getContext('2d');if(!ctx)throw new Error('PNG export is unavailable.');if(!Number.isInteger(width)||!Number.isInteger(height)||width<256||height<256||width>4096||height>4096)throw new Error('Invalid logo export dimensions.');ctx.clearRect(0,0,width,height);ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high';const scale=Math.min(width/master.width,height/master.height)*.94,w=master.width*scale,h=master.height*scale;ctx.drawImage(master,(width-w)/2,(height-h)/2,w,h);return new Promise((resolve,reject)=>c.toBlob(b=>b?resolve(b):reject(new Error('PNG export failed.')),'image/png'));}
