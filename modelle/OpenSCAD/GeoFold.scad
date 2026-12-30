// GeoFold V1: two printed components, two 2 mm transparent panels.
// Export either part by changing part or using -D 'part="pusher"'.
part = "base"; // [base,pusher]
L = 180;
W = 82;
base_h = 8;
end_wall = 7;
wall_h = 55;
window_thickness = 2;
slot_clearance = 0.5;
slot_w = window_thickness + slot_clearance;
side_margin = 5;
slot_depth = 5;
slot_start = 2;
slot_end = L-end_wall;
side_clearance = 0.4;
inner_w = W-2*(side_margin+slot_w);
pusher_w = inner_w-2*side_clearance;
pusher_h = wall_h-1;
pusher_t = 5;
$fn = 40;
module base(){
  difference(){
    union(){
      cube([L,W,base_h]);
      translate([L-end_wall,0,base_h-0.1]) cube([end_wall,W,wall_h+0.1]);
      // Outer window supports, no protrusion into the sand chamber.
      for(x=[slot_start,83]) for(y=[0,W-side_margin])
        translate([x,y,base_h-0.1]) cube([10,side_margin,30.1]);
    }
    for(y=[side_margin,W-side_margin-slot_w])
      translate([slot_start,y,base_h-slot_depth])
        cube([slot_end-slot_start,slot_w,slot_depth+0.2]);
    // External marks at 10 mm intervals; mark with contrasting paint if desired.
    for(x=[20:10:160]) if(x<83 || x>93)
      translate([x,0.2,base_h-0.6]) cube([0.75,(x%50==0)?4:2.5,0.8]);
  }
}
module pusher(){
  // Print with smooth compression face on the bed. Handle projects from back.
  union(){
    cube([pusher_w,pusher_h,pusher_t]);
    translate([pusher_w/2-13,pusher_h/2-11,pusher_t-0.1]) cube([26,22,29.1]);
  }
}
if(part=="base") base();
else if(part=="pusher") pusher();
else assert(false,"Unknown part");
echo(window_length=slot_end-slot_start-0.5,window_height=wall_h+slot_depth,window_thickness=window_thickness,inner_width=inner_w,pusher_width=pusher_w);
