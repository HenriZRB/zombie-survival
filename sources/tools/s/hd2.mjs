const V=(x,z,y,p=0.05,h=9.5,n=10)=>`(()=>{const g=__rz;g.hour=${'${h}'};1})()`;
const S=(x,z,y,p,h)=>`(()=>{const g=__rz;g.hour=${h};g.body.place(-950+${x},950+${z},${x===99?0:undefined});g.cam.yaw=${y};g.cam.pitch=${p};g.body.yaw=${y}+Math.PI;g.cam.first=true;g.world.dirty=true;while(g.world.stream(g.body.x,g.body.z,50)>0);g.T.step(40);g.T.draw(14);const i=g.pipe.r.info;return ['tris '+i.render.triangles,'appels '+i.render.calls,g.inside,g.err||''].join(' ')})()`;
export default [S(-3.6,17.4,0.2,0.12,11),S(19,8.5,-1.25,0.03,19.8),S(-3.6,15.4,1.0,0.05,23.5),S(160,-160,2.2,0.02,7)];
