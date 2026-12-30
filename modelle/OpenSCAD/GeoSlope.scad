// GeoSlope V1: tube to create a granular pile, and angle reference gauge.
part="tube"; // [tube,gauge]
inner_d=44;
wall=2.4;
H=55;
flare=4;
flare_h=5;
gauge_r=82;
gauge_t=2.6;
$fn=100;
module tube(){
  ri=inner_d/2;
  ro=ri+wall;
  rotate_extrude() polygon([[ri,0],[ro,0],[ro,H-flare_h],[ro+flare,H],[ri,H]]);
}
// Simple engraved vector numerals; no system fonts needed.
module digit(n){
  segs=[[0.4,4.0,1.8,0.5],[2.0,2.4,0.5,1.8],[2.0,0.3,0.5,1.8],[0.4,0,1.8,0.5],[0,0.3,0.5,1.8],[0,2.4,0.5,1.8],[0.4,2.0,1.8,0.5]];
  active=[[0,1,2,3,4,5],[1,2],[0,1,6,4,3],[0,1,6,2,3],[5,6,1,2],[0,5,6,2,3],[0,5,6,4,2,3]];
  for(k=active[n]) translate([segs[k][0],segs[k][1],0]) cube([segs[k][2],segs[k][3],0.8]);
}
module number(n){
  translate([-3,-2.25,0]) digit(n);
  translate([0.3,-2.25,0]) digit(0);
}
module gauge(){
  difference(){
    linear_extrude(height=gauge_t)
      polygon(concat([[0,0]], [for(a=[0:1:60]) [gauge_r*cos(a),gauge_r*sin(a)]]));
    for(a=[10:5:55]){
      translate([0,0,gauge_t-0.55]) rotate([0,0,a])
        translate([4,-0.36,0]) cube([(a%10==0?61:70)-4,0.72,0.75]);
      if(a%10==0) translate([72*cos(a),72*sin(a),gauge_t-0.55])
        rotate([0,0,a-90]) number(a/10);
    }

  }
}
if(part=="tube") tube();
else if(part=="gauge") gauge();
else assert(false,"Unknown part");
