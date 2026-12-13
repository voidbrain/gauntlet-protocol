// drone:battery-strap-plate-holdout:reference
$fn = 64;
difference() {
  translate([-22, -18, 0]) cube([44, 36, 3]);
  for (x = [-16, 16])
    translate([x - 1.75, -11, -1]) cube([3.5, 22, 5]);
  for (x = [-10, 10], y = [-10, 10])
    translate([x, y, -1]) cylinder(h = 5, d = 3.2);
}
