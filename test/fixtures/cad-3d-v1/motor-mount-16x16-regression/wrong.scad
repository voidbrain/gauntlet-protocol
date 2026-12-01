// drone:motor-mount-16x16-regression:hole-offset
$fn = 64;
difference() {
  translate([-12, -12, 0]) cube([24, 24, 3.5]);
  for (x = [-8.5, 8.5], y = [-8, 8])
    translate([x, y, -1]) cylinder(h = 5.5, d = 2.2);
  translate([0, 0, -1]) cylinder(h = 5.5, d = 6.0);
}
