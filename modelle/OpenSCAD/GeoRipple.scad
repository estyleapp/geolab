// GeoRipple V1: one printed hand-driven submerged sand tray.
// A separate transparent tub is required. All lengths are in mm.
L=155;
W=76;
floor_h=3;
side_wall=2.4;
rim_h=8;
ramp_l=13;
handle_h=75;
handle_w=16;
handle_l=12;
$fn=40;
module ramp_at_end(){
  // x-z right triangle, extruded across the width of the bed.
  translate([0,W-side_wall,floor_h-0.05]) rotate([90,0,0])
    linear_extrude(height=W-2*side_wall)
      polygon([[0,0],[ramp_l,0],[0,rim_h+0.05]]);
}
union(){
  cube([L,W,floor_h]);
  for(y=[0,W-side_wall]) translate([0,y,floor_h-0.1]) cube([L,side_wall,rim_h+0.1]);
  ramp_at_end();
  translate([L,0,0]) mirror([1,0,0]) ramp_at_end();
  // Short thick post anchored to the end ramp, no assembly needed.
  translate([0,(W-handle_w)/2,floor_h-0.1])
    cube([handle_l,handle_w,handle_h-floor_h+0.1]);
  // Triangular gussets support the post in the direction of movement.
  for(y=[(W-handle_w)/2,(W+handle_w)/2-3])
    translate([handle_l-0.1,y+3,floor_h-0.05]) rotate([90,0,0])
      linear_extrude(height=3) polygon([[0,0],[15,0],[0,30]]);
}
