import {baseHeading,referenceRoll,shotWidth,YARD} from './simulation.mjs';

export function toFramePoint(hole,x,y) {
  const theta=-Math.PI/2-Math.atan2(hole.green[1]-hole.tee[1],hole.green[0]-hole.tee[0]);
  const scale=hole.shot.pixels_per_yard*(hole.pixel_m[0]+hole.pixel_m[1])/2/YARD;
  const dx=x-hole.tee[0],dy=y-hole.tee[1];
  return [
    hole.shot.tee[0]+scale*(Math.cos(theta)*dx-Math.sin(theta)*dy),
    hole.shot.tee[1]+scale*(Math.sin(theta)*dx+Math.cos(theta)*dy)
  ];
}

export function targetGeometry(hole,club,profiles,weatherDelta=0,expectedRoll=null) {
  const angle=baseHeading(hole,club.carry)+(club.aim||0)*Math.PI/180;
  const target=toFramePoint(hole,
    hole.tee[0]+Math.cos(angle)*club.carry*YARD/hole.pixel_m[0],
    hole.tee[1]+Math.sin(angle)*club.carry*YARD/hole.pixel_m[1]);
  const tee=hole.shot.tee;
  const heading=Math.atan2(target[1]-tee[1],target[0]-tee[0]);
  const roll=expectedRoll??referenceRoll(club,profiles)*(1+weatherDelta);
  return {target,tee,heading,radius:club.carry*hole.shot.pixels_per_yard,
    outer:(club.carry+roll)*hole.shot.pixels_per_yard,
    half:Math.asin(Math.min(.98,shotWidth(club)/(2*club.carry)))};
}
