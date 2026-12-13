// drone:battery-strap-plate-holdout:wrong-slot
$fn = 64;
difference() {
  translate([-22, -18, 0]) cube([44, 36, 3]);
  for (x = [-16, 16])
    translate([x - 1.0, -11, -1]) cube([2.0, 22, 5]);
  for (x = [-10, 10], y = [-10, 10])
    translate([x, y, -1]) cylinder(h = 5, d = 3.2);
}
