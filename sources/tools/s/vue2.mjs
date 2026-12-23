const S=(x,z,y,p,h)=>`(()=>{const g=__rz;g.hour=${h};g.body.place(-950+${x},950+${z});g.cam.yaw=${y};g.cam.pitch=${p};g.body.yaw=${y}+Math.PI*0.95;g.cam.first=true;g.world.dirty=true;while(g.world.stream(g.body.x,g.body.z,50)>0);g.T.step(40);g.T.draw(14);return g.cam.pos.x.toFixed(1)+' '+g.cam.pos.z.toFixed(1)})()`;
export default [S(84,20,-2.784,0.05,14.43),S(92,40,-2.784,0.05,14.43)];
