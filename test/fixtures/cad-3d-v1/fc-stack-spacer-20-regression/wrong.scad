// drone:fc-stack-spacer-20-regression:wrong-diameter
$fn = 64;
difference() {
  translate([-13.5, -13.5, 0]) cube([27, 27, 4]);
  for (x = [-10, 10], y = [-10, 10])
    translate([x, y, -1]) cylinder(h = 6, d = 3.2);
  translate([0, 0, -1]) cylinder(h = 6, d = 8.0);
}
