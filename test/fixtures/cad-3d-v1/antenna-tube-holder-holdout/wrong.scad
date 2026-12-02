// drone:antenna-tube-holder-holdout:wrong-diameter
$fn = 64;
difference() {
  union() {
    translate([-12, -6, 0]) cube([24, 12, 3]);
    translate([0, 0, 3]) cylinder(h = 12, d = 8.4);
  }
  for (x = [-8, 8])
    translate([x, 0, -1]) cylinder(h = 5, d = 2.2);
  translate([0, 0, -1]) cylinder(h = 17, d = 4.6);
}
