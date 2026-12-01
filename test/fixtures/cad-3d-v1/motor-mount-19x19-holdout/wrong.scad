// drone:motor-mount-19x19-holdout:hole-offset
$fn = 64;
difference() {
  translate([-14, -14, 0]) cube([28, 28, 4]);
  for (x = [-10.0, 10.0], y = [-9.5, 9.5])
    translate([x, y, -1]) cylinder(h = 6, d = 3.2);
  translate([0, 0, -1]) cylinder(h = 6, d = 8.0);
}
